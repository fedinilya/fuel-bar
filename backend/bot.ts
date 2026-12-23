import type { OrdersChat } from "./config";
import { InvalidOrderError, parseOrder, sendOrder, type Order } from "./order";
import type { TelegramBot } from "./telegram";

export interface TelegramUpdate {
  update_id: number;
  message?: {
    chat: { id: number; type: string };
    from?: { id: number; username?: string; first_name?: string; last_name?: string };
    message_thread_id?: number;
    text?: string;
    web_app_data?: { data: string };
  };
}

type TelegramMessage = NonNullable<TelegramUpdate["message"]>;

export interface BotContext {
  bot: TelegramBot;
  webAppUrl: string;
  ordersChat?: OrdersChat;
  isLocal?: boolean;
}

export async function handleUpdate({ message }: TelegramUpdate, context: BotContext) {
  if (typeof message?.chat?.id !== "number") return;

  // In groups Telegram sends commands as "/start@bot_name".
  const command = message.text?.split(/[\s@]/, 1)[0];
  if (command === "/start") await replyToStart(message, context);
  else if (command === "/id") await replyWithIds(message, context);
  else if (message.web_app_data) await acceptOrder(message, message.web_app_data.data, context);
}

async function replyToStart({ chat }: TelegramMessage, { bot, webAppUrl }: BotContext) {
  if (chat.type !== "private") {
    await bot.sendMessage(
      chat.id,
      "Группа подключена для уведомлений о заказах. Для оформления заказа откройте личный чат с ботом.",
    );
    return;
  }

  const webApp = { url: webAppUrl };
  await bot.sendMessage(chat.id, "FUEL BAR — выберите топливо и оформите доставку.", {
    reply_markup: { inline_keyboard: [[{ text: "Открыть магазин", web_app: webApp }]] },
  });
  try {
    await bot.call("setChatMenuButton", {
      chat_id: chat.id,
      menu_button: { type: "web_app", text: "Магазин", web_app: webApp },
    });
  } catch (error) {
    // The inline button above already opens the shop.
    console.error("Failed to set the shop menu button:", error);
  }
}

async function replyWithIds(message: TelegramMessage, { bot }: BotContext) {
  const threadId = message.message_thread_id;
  const threadLine = threadId
    ? `ID темы: ${threadId}`
    : "Чтобы получить ID темы, отправьте /id внутри неё.";
  await bot.sendMessage(message.chat.id, `Chat ID группы: ${message.chat.id}\n${threadLine}`, {
    message_thread_id: threadId,
  });
}

function describeCustomer({ from, chat }: TelegramMessage) {
  if (from?.username) return `@${from.username}`;
  return [from?.first_name, from?.last_name].filter(Boolean).join(" ") || `chat_id ${chat.id}`;
}

/** Handles orders that Telegram delivers as Mini App data instead of through /api/order. */
async function acceptOrder(message: TelegramMessage, data: string, context: BotContext) {
  const { bot, ordersChat, isLocal } = context;
  const chatId = message.chat.id;
  if (!ordersChat) {
    console.error("TELEGRAM_ADMIN_CHAT_ID is not configured; the order was not sent.");
    await bot.sendMessage(chatId, "Прием заказов временно не настроен. Попробуйте позже.");
    return;
  }

  let order: Order;
  try {
    order = parseOrder(JSON.parse(data));
  } catch (error) {
    const reason = error instanceof InvalidOrderError ? error.message : "Некорректные данные заказа.";
    await bot.sendMessage(chatId, `Заказ не принят: ${reason}`);
    return;
  }

  const customer = describeCustomer(message);
  const number = await sendOrder(bot, ordersChat, order, { customer, isLocal });
  try {
    await bot.sendMessage(
      chatId,
      `Заказ принят! Номер заказа: ${number}. Оператор свяжется с вами.`,
    );
  } catch (error) {
    // Rethrowing would make Telegram redeliver the update and duplicate the order.
    console.error(`Order ${number} was sent, but the customer was not notified:`, error);
  }
}
