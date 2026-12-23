import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EMPTY_ORDER, toOrderPayload } from "../src/lib/order";
import { createOrderNumber, parseOrder } from "./order";
import { handleOrderRequest } from "./order-endpoint";
import { handleWebhookRequest } from "./webhook-endpoint";

const ORDER_NUMBER = /FB-[0-9A-HJKMNP-TV-Z]{6}/;
const ENV = {
  TELEGRAM_BOT_TOKEN: "test-token",
  TELEGRAM_ADMIN_CHAT_ID: "-100123",
  TELEGRAM_ADMIN_THREAD_ID: "456",
  TELEGRAM_WEBHOOK_SECRET: "secret",
  WEB_APP_URL: "https://fuel.example",
};
const ORDER = {
  fuel: "95 бензин",
  liters: 200,
  totalPrice: 1,
  address: "Киев, Крещатик 1",
  phone: "+380501234567",
  deliveryDate: "2026-12-25",
  deliveryTime: "18:30",
  comment: "Позвонить заранее",
};

const telegram = vi.fn<(method: string, params: any) => object>();
const reply = (result: unknown = true) => ({ ok: true, result });
const sent = () =>
  telegram.mock.calls.filter(([method]) => method === "sendMessage").map(([, params]) => params);

beforeEach(() => {
  telegram.mockReset().mockReturnValue(reply());
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    expect(url).toMatch(/^https:\/\/api\.telegram\.org\/bottest-token\//);
    return Response.json(telegram(url.split("/").pop()!, JSON.parse(init.body as string)));
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("parseOrder", () => {
  it("accepts exactly what the site sends", () => {
    const draft = { ...EMPTY_ORDER, address: "Київ", phone: "+38 (067) 123 45 67" };
    expect(parseOrder(toOrderPayload(draft))).toEqual({ ...draft, total: 1400 });
  });

  it("recalculates the total and ignores the one from the client", () => {
    expect(parseOrder(ORDER).total).toBe(13_000);
    expect(parseOrder({ ...ORDER, liters: 100 }).total).toBe(7_000);
  });

  it("collapses line breaks, so a comment cannot imitate other order lines", () => {
    expect(parseOrder({ ...ORDER, comment: " a\n\nСумма: 1 ₴ " }).comment).toBe("a Сумма: 1 ₴");
  });

  it.each([
    ["not an object", null],
    ["an array", []],
    ["another fuel", { ...ORDER, fuel: "ДТ" }],
    ["a fuel object", { ...ORDER, fuel: { name: "95 бензин" } }],
    ["a volume off the step", { ...ORDER, liters: 15 }],
    ["too little volume", { ...ORDER, liters: 0 }],
    ["too much volume", { ...ORDER, liters: 310 }],
    ["volume as text", { ...ORDER, liters: "20" }],
    ["a blank address", { ...ORDER, address: "  " }],
    ["a missing phone", { ...ORDER, phone: undefined }],
    ["a short phone", { ...ORDER, phone: "12345" }],
    ["an impossible date", { ...ORDER, deliveryDate: "2026-02-31" }],
    ["an impossible time", { ...ORDER, deliveryTime: "24:00" }],
    ["a long comment", { ...ORDER, comment: "x".repeat(1001) }],
  ])("rejects %s", (_name, payload) => {
    expect(() => parseOrder(payload)).toThrow();
  });
});

describe("createOrderNumber", () => {
  it("is short, depends only on time and does not repeat", () => {
    expect(createOrderNumber()).toMatch(new RegExp(`^${ORDER_NUMBER.source}$`));
    const start = 1_800_000_000_000;
    const numbers = Array.from({ length: 10_000 }, (_, i) => createOrderNumber(start + i * 100));
    expect(new Set(numbers).size).toBe(10_000);
  });
});

describe("order endpoint", () => {
  const post = (body: string, headers: Record<string, string> = {}, env: object = ENV) =>
    handleOrderRequest(
      new Request("https://fuel.example/api/order", {
        method: "POST",
        headers: {
          Origin: "https://fuel.example",
          "Content-Type": "application/json",
          ...headers,
        },
        body,
      }),
      env as typeof ENV,
    );

  it("sends the order to the group topic and returns its number", async () => {
    const response = await post(JSON.stringify(ORDER));
    const { orderNumber } = await response.json();

    expect(response.status).toBe(200);
    expect(sent()).toEqual([
      {
        chat_id: -100123,
        message_thread_id: 456,
        text: [
          "Новый заказ FUEL BAR",
          `Номер заказа: ${orderNumber}`,
          "Топливо: 95 бензин",
          "Объем: 200 л",
          "Сумма: 13000 ₴",
          "Адрес: Киев, Крещатик 1",
          "Телефон: +380501234567",
          "Дата доставки: 25.12.2026",
          "Время доставки: 18:30",
          "Комментарий: Позвонить заранее",
        ].join("\n"),
      },
    ]);
  });

  it.each([
    [403, "another origin", "{}", { Origin: "https://other.example" }, ENV],
    [403, "a non-HTTPS shop", "{}", { Origin: "http://a.b" }, { ...ENV, WEB_APP_URL: "http://a.b" }],
    [415, "a non-JSON type", "{}", { "Content-Type": "text/plain" }, ENV],
    [413, "a huge body", `"${"я".repeat(6000)}"`, {}, ENV],
    [400, "broken JSON", "{", {}, ENV],
    [400, "an invalid order", "{}", {}, ENV],
    [503, "a missing token", "{}", {}, { ...ENV, TELEGRAM_BOT_TOKEN: "" }],
    [503, "a bad chat ID", JSON.stringify(ORDER), {}, { ...ENV, TELEGRAM_ADMIN_CHAT_ID: "group" }],
    [503, "a bad topic ID", JSON.stringify(ORDER), {}, { ...ENV, TELEGRAM_ADMIN_THREAD_ID: "0" }],
  ])("answers %i to %s without sending anything", async (status, _name, body, headers, env) => {
    expect((await post(body, headers as Record<string, string>, env)).status).toBe(status);
    expect(telegram).not.toHaveBeenCalled();
  });

  it("explains why Telegram refused the message", async () => {
    telegram.mockReturnValue({
      ok: false,
      error_code: 400,
      description: "Bad Request: message thread not found",
    });
    const response = await post(JSON.stringify(ORDER));
    expect(response.status).toBe(502);
    expect((await response.json()).error).toContain("message thread not found");
  });

  it("answers 502 without leaking the token when Telegram is unreachable", async () => {
    vi.stubGlobal("fetch", async () => {
      throw new TypeError("fetch failed");
    });
    const response = await post(JSON.stringify(ORDER));
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain("test-token");
  });
});

describe("webhook endpoint", () => {
  const post = (message: object, secret = "secret", env: object = ENV) =>
    handleWebhookRequest(
      new Request("https://fuel.example/api/webhook", {
        method: "POST",
        headers: { "X-Telegram-Bot-Api-Secret-Token": secret },
        body: JSON.stringify({ update_id: 1, message }),
      }),
      env as typeof ENV,
    );
  const customer = { id: 123, type: "private" };
  const group = { id: -100123, type: "supergroup" };

  it("rejects a wrong secret", async () => {
    expect((await post({ chat: customer, text: "/start" }, "wrong")).status).toBe(403);
    expect(telegram).not.toHaveBeenCalled();
  });

  it("offers the shop in a private chat", async () => {
    await post({ chat: customer, text: "/start" });
    const webApp = { url: "https://fuel.example" };
    expect(sent()[0].reply_markup).toEqual({
      inline_keyboard: [[{ text: "Открыть магазин", web_app: webApp }]],
    });
    expect(telegram).toHaveBeenCalledWith("setChatMenuButton", {
      chat_id: 123,
      menu_button: { type: "web_app", text: "Магазин", web_app: webApp },
    });
  });

  it("does not offer the shop button in a group", async () => {
    await post({ chat: group, text: "/start@fuel_bar_bot" });
    expect(telegram).toHaveBeenCalledTimes(1);
    expect(sent()[0].text).toContain("личный чат");
    expect(sent()[0].reply_markup).toBeUndefined();
  });

  it("answers /id inside the same topic, even before the group is configured", async () => {
    const env = { ...ENV, TELEGRAM_ADMIN_CHAT_ID: undefined };
    await post({ chat: group, message_thread_id: 456, text: "/id" }, "secret", env);
    expect(sent()).toEqual([
      { chat_id: -100123, message_thread_id: 456, text: "Chat ID группы: -100123\nID темы: 456" },
    ]);
  });

  it("tells the group and the customer the same order number", async () => {
    const data = JSON.stringify(ORDER);
    await post({ chat: customer, from: { id: 123, first_name: "Клиент" }, web_app_data: { data } });
    const [toGroup, toCustomer] = sent();
    expect(toGroup).toMatchObject({ chat_id: -100123, message_thread_id: 456 });
    expect(toGroup.text).toContain("Клиент: Клиент");
    expect(toCustomer.chat_id).toBe(123);
    expect(toCustomer.text).toContain(toGroup.text.match(ORDER_NUMBER)[0]);
  });

  it("asks for a retry only when the group did not get the order", async () => {
    const message = { chat: customer, web_app_data: { data: JSON.stringify(ORDER) } };
    const refuse = { ok: false, error_code: 403, description: "Forbidden" };

    telegram.mockImplementation((_method, { chat_id }) => (chat_id === 123 ? refuse : reply()));
    expect((await post(message)).status).toBe(200);
    telegram.mockImplementation(() => refuse);
    expect((await post(message)).status).toBe(500);
  });

  it("ignores other messages", async () => {
    expect((await post({ chat: customer, text: "привет" })).status).toBe(200);
    expect(telegram).not.toHaveBeenCalled();
  });
});
