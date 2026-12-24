import { matchLanguage } from "../../src/i18n/language";
import { config } from "../config";
import { botTexts } from "./bot-texts";
import { callTelegram, sendMessage } from "./telegram-service";

export interface TelegramUpdate {
  update_id: number;
  message?: {
    chat: { id: number; type: string };
    from?: { language_code?: string };
    message_thread_id?: number;
    text?: string;
  };
}

type TelegramMessage = NonNullable<TelegramUpdate["message"]>;

/** Customers get the shop button for any message; commands are only for setting up a group. */
export async function handleUpdate({ message }: TelegramUpdate) {
  if (!message) return;
  if (message.chat.type === "private") await offerShop(message);
  else await handleGroupCommand(message);
}

async function handleGroupCommand({ chat, text, message_thread_id }: TelegramMessage) {
  // In groups Telegram sends commands as "/start@bot_name".
  const command = text?.split(/[\s@]/, 1)[0];

  if (command === "/start") {
    await sendMessage(
      chat.id,
      "Группа подключена для уведомлений о заказах. Для оформления заказа откройте личный чат с ботом.",
    );
  }
  if (command === "/id") {
    const threadLine = message_thread_id
      ? `ID темы: ${message_thread_id}`
      : "Чтобы получить ID темы, отправьте /id внутри неё.";
    await sendMessage(chat.id, `Chat ID группы: ${chat.id}\n${threadLine}`, { message_thread_id });
  }
}

async function offerShop({ chat, from }: TelegramMessage) {
  const texts = botTexts[matchLanguage([from?.language_code])];
  const webApp = { url: config.shopUrl };
  await sendMessage(chat.id, texts.welcome, {
    reply_markup: { inline_keyboard: [[{ text: texts.openShop, web_app: webApp }]] },
  });
  await callTelegram("setChatMenuButton", {
    chat_id: chat.id,
    menu_button: { type: "web_app", text: texts.menuButton, web_app: webApp },
    // The message above already opens the shop, so this is not worth failing for.
  }).catch((error) => console.error("Failed to set the shop menu button:", error));
}
