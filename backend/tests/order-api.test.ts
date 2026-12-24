import { describe, expect, it, vi } from "vitest";
import { POST as postOrder } from "../../api/order";
import { ORDER, sent, telegram } from "./setup";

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
        parse_mode: "HTML",
        text: [
          `<b>🆕 Новый заказ</b> ${orderNumber}`,
          "",
          "⛽️ <b>95 бензин — 200 л</b>",
          "💰 <b>13\u00a0000 ₴</b>",
          "",
          "📍 Киев, Крещатик 1",
          "📞 +380501234567",
          "🕒 пт, 25 декабря, 18:30",
          "",
          "💬 <i>Позвонить заранее</i>",
        ].join("\n"),
      },
    ]);
  });

  it("escapes markup and makes a masked phone tappable", async () => {
    const { address, phone } = { address: "<b>Київ</b> & Ко", phone: "+38 (067) 123 45 67" };
    await post(JSON.stringify({ fuel: ORDER.fuel, liters: 20, address, phone }));
    expect(sent()[0].text).toContain("📍 &lt;b&gt;Київ&lt;/b&gt; &amp; Ко\n📞 +380671234567");
    expect(sent()[0].text).toMatch(/🕒 Любое время$/);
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
