import { config } from "../config";
import { callTelegram, sendMessage } from "./telegram-service";

export interface TelegramUpdate {
  update_id: number;
  message?: {
    chat: { id: number; type: string };
    message_thread_id?: number;
    text?: string;
  };
}

/** Answers bot commands. Orders arrive through /api/order, not here. */
export async function handleUpdate({ message }: TelegramUpdate) {
  // In groups Telegram sends commands as "/start@bot_name".
  const command = message?.text?.split(/[\s@]/, 1)[0];
  if (!message || !command) return;

  const { chat, message_thread_id: threadId } = message;
  if (command === "/id") {
    const threadLine = threadId
      ? `ID темы: ${threadId}`
      : "Чтобы получить ID темы, отправьте /id внутри неё.";
    await sendMessage(chat.id, `Chat ID группы: ${chat.id}\n${threadLine}`, {
      message_thread_id: threadId,
    });
  } else if (command === "/start" && chat.type === "private") {
    await offerShop(chat.id);
  } else if (command === "/start") {
    await sendMessage(
      chat.id,
      "Группа подключена для уведомлений о заказах. Для оформления заказа откройте личный чат с ботом.",
    );
  }
}

async function offerShop(chatId: number) {
  const webApp = { url: config.shopUrl };
  await sendMessage(chatId, "FUEL BAR — выберите топливо и оформите доставку.", {
    reply_markup: { inline_keyboard: [[{ text: "Открыть магазин", web_app: webApp }]] },
  });
  await callTelegram("setChatMenuButton", {
    chat_id: chatId,
    menu_button: { type: "web_app", text: "Магазин", web_app: webApp },
    // The message above already opens the shop, so this is not worth failing for.
  }).catch((error) => console.error("Failed to set the shop menu button:", error));
}
