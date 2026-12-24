import { describe, expect, it, vi } from "vitest";
import { POST as postWebhook } from "../../api/webhook";
import { sent, telegram } from "./setup";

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
    await expect(post({ chat: customer, text: "/start" }, "")).rejects.toThrow("is not set");
    expect(telegram).not.toHaveBeenCalled();
  });

  it.each([
    ["/start", { text: "/start" }],
    ["/id", { text: "/id" }],
    ["plain text", { text: "привет" }],
    ["a sticker", {}],
  ])("answers %s in a private chat with the shop button", async (_name, content) => {
    await post({ chat: customer, ...content });
    expect(sent()).toHaveLength(1);
    const webApp = { url: "https://fuel.example" };
    expect(sent()[0].reply_markup).toEqual({
      inline_keyboard: [[{ text: "Відкрити магазин", web_app: webApp }]],
    });
    expect(telegram).toHaveBeenCalledWith("setChatMenuButton", {
      chat_id: 123,
      menu_button: { type: "web_app", text: "Магазин", web_app: webApp },
    });
  });

  it.each([
    ["uk", "Відкрити магазин"],
    ["ru", "Открыть магазин"],
    ["en", "Відкрити магазин"],
  ])("speaks to a customer whose Telegram is in %s", async (language_code, button) => {
    await post({ chat: customer, from: { language_code }, text: "/start" });
    expect(sent()[0].reply_markup.inline_keyboard[0][0].text).toBe(button);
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

  it("stays silent on ordinary group messages", async () => {
    expect((await post({ chat: group, text: "привет" })).status).toBe(200);
    expect((await post({ chat: group })).status).toBe(200);
    expect(telegram).not.toHaveBeenCalled();
  });
});
