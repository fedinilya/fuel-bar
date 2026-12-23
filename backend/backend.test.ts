import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as postOrder } from "../api/order";
import { POST as postWebhook } from "../api/webhook";
import { EMPTY_ORDER, toOrderPayload } from "../src/lib/order";
import { createOrderNumber, parseOrder } from "./order";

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
const sent = () =>
  telegram.mock.calls.filter(([method]) => method === "sendMessage").map(([, params]) => params);

beforeEach(() => {
  telegram.mockReset().mockReturnValue({ ok: true, result: true });
  for (const [name, value] of Object.entries(ENV)) vi.stubEnv(name, value);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    expect(url).toMatch(/^https:\/\/api\.telegram\.org\/bottest-token\//);
    return Response.json(telegram(url.split("/").pop()!, JSON.parse(init.body as string)));
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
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

describe("POST /api/order", () => {
  const post = (body: string, origin = "https://fuel.example") =>
    postOrder(
      new Request("https://fuel.example/api/order", {
        method: "POST",
        headers: { Origin: origin, Host: "fuel.example" },
        body,
      }),
    );

  it("sends the order to the group topic and returns its number", async () => {
    const response = await post(JSON.stringify(ORDER));
    const { orderNumber } = await response.json();

    expect(response.status).toBe(200);
    expect(sent()).toEqual([
      {
        chat_id: "-100123",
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
    [403, "another site", "{}", "https://other.example"],
    [403, "a sandboxed page", "{}", "null"],
    [403, "a missing origin", "{}", ""],
    [400, "broken JSON", "{", undefined],
    [400, "an invalid order", "{}", undefined],
  ])("answers %i to %s without sending anything", async (status, _name, body, origin) => {
    expect((await post(body, origin)).status).toBe(status);
    expect(telegram).not.toHaveBeenCalled();
  });

  it("explains why Telegram refused the message", async () => {
    telegram.mockReturnValue({ ok: false, description: "Bad Request: message thread not found" });
    const response = await post(JSON.stringify(ORDER));
    expect(response.status).toBe(502);
    expect((await response.json()).error).toContain("message thread not found");
  });

  it("does not report success when the order cannot be delivered", async () => {
    vi.stubEnv("TELEGRAM_ADMIN_CHAT_ID", "");
    expect((await post(JSON.stringify(ORDER))).status).toBe(500);

    vi.stubEnv("TELEGRAM_ADMIN_CHAT_ID", "-100123");
    vi.stubGlobal("fetch", async () => {
      throw new TypeError("fetch failed");
    });
    expect((await post(JSON.stringify(ORDER))).status).toBe(500);
  });
});

describe("POST /api/webhook", () => {
  const post = (message: object, secret = "secret") =>
    postWebhook(
      new Request("https://fuel.example/api/webhook", {
        method: "POST",
        headers: { "X-Telegram-Bot-Api-Secret-Token": secret },
        body: JSON.stringify({ update_id: 1, message }),
      }),
    );
  const customer = { id: 123, type: "private" };
  const group = { id: -100123, type: "supergroup" };

  it("rejects a wrong secret, and everything when no secret is configured", async () => {
    expect((await post({ chat: customer, text: "/start" }, "wrong")).status).toBe(403);
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "");
    expect((await post({ chat: customer, text: "/start" }, "")).status).toBe(403);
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

  it("answers /id inside the same topic", async () => {
    await post({ chat: group, message_thread_id: 456, text: "/id" });
    expect(sent()).toEqual([
      { chat_id: -100123, message_thread_id: 456, text: "Chat ID группы: -100123\nID темы: 456" },
    ]);
  });

  it("ignores other messages", async () => {
    expect((await post({ chat: customer, text: "привет" })).status).toBe(200);
    expect((await post({ chat: customer })).status).toBe(200);
    expect(telegram).not.toHaveBeenCalled();
  });
});
