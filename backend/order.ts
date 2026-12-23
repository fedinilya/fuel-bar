import { parseIsoDate } from "../src/lib/date-time";
import { calculatePricing, FUEL_NAME, VOLUME } from "../src/lib/pricing";
import type { OrdersChat } from "./config";
import type { TelegramBot } from "./telegram";

export interface Order {
  liters: number;
  total: number;
  address: string;
  phone: string;
  deliveryDate: string;
  deliveryTime: string;
  comment: string;
}

/** The order data is wrong; the message is safe to show to the customer. */
export class InvalidOrderError extends Error {}

function cleanText(value: unknown, field: string, limit: number) {
  if (typeof value !== "string") throw new InvalidOrderError(`Некорректное поле: ${field}.`);
  const text = value.trim().replace(/\s+/g, " ");
  if (text.length > limit) throw new InvalidOrderError(`Слишком длинное поле: ${field}.`);
  return text;
}

function requiredText(value: unknown, field: string, limit: number) {
  const text = cleanText(value, field, limit);
  if (!text) throw new InvalidOrderError(`Укажите поле: ${field}.`);
  return text;
}

/** Validates untrusted order data. The total is always recalculated here. */
export function parseOrder(payload: unknown): Order {
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    throw new InvalidOrderError("Некорректные данные заказа.");
  }
  const data = payload as Record<string, unknown>;
  if (data.fuel !== FUEL_NAME) throw new InvalidOrderError("Выбран неизвестный вид топлива.");

  const { liters, deliveryDate: date = "", deliveryTime: time = "", comment = "" } = data;
  if (
    typeof liters !== "number" ||
    !(liters >= VOLUME.min && liters <= VOLUME.max) ||
    liters % VOLUME.step !== 0
  ) {
    throw new InvalidOrderError(
      `Объем должен быть от ${VOLUME.min} до ${VOLUME.max} л с шагом ${VOLUME.step} л.`,
    );
  }

  const address = requiredText(data.address, "адрес", 500);
  const phone = requiredText(data.phone, "телефон", 50);
  const phoneDigits = phone.replace(/\D/g, "").length;
  if (phoneDigits < 10 || phoneDigits > 20) {
    throw new InvalidOrderError("Проверьте номер телефона.");
  }

  const deliveryDate = cleanText(date, "дата", 10);
  if (deliveryDate && !parseIsoDate(deliveryDate)) {
    throw new InvalidOrderError("Некорректная дата доставки.");
  }
  const deliveryTime = cleanText(time, "время", 5);
  if (deliveryTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(deliveryTime)) {
    throw new InvalidOrderError("Некорректное время доставки.");
  }

  return {
    liters,
    total: calculatePricing(liters).total,
    address,
    phone,
    deliveryDate,
    deliveryTime,
    comment: cleanText(comment, "комментарий", 1000),
  };
}

// No I, L, O or U, so a number is easy to read out over the phone.
const NUMBER_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const NUMBER_LENGTH = 6;

/** Encodes the order time in tenths of a second; the sequence repeats after 3.4 years. */
export function createOrderNumber(timestampMs = Date.now()) {
  let ticks = Math.floor(timestampMs / 100);
  let number = "";
  for (let position = 0; position < NUMBER_LENGTH; position++) {
    number = NUMBER_ALPHABET[ticks % NUMBER_ALPHABET.length] + number;
    ticks = Math.floor(ticks / NUMBER_ALPHABET.length);
  }
  return `FB-${number}`;
}

export interface OrderSource {
  /** Known when the order came through a Telegram chat. */
  customer?: string;
  /** Marks orders sent from a developer's computer. */
  isLocal?: boolean;
}

function formatOrder(order: Order, number: string, { customer, isLocal }: OrderSource) {
  const deliveryDate = order.deliveryDate.split("-").reverse().join(".");
  return [
    isLocal ? "Новый локальный заказ FUEL BAR" : "Новый заказ FUEL BAR",
    `Номер заказа: ${number}`,
    `Топливо: ${FUEL_NAME}`,
    `Объем: ${order.liters} л`,
    `Сумма: ${order.total} ₴`,
    `Адрес: ${order.address}`,
    `Телефон: ${order.phone}`,
    customer && `Клиент: ${customer}`,
    deliveryDate && `Дата доставки: ${deliveryDate}`,
    order.deliveryTime && `Время доставки: ${order.deliveryTime}`,
    order.comment && `Комментарий: ${order.comment}`,
  ]
    .filter(Boolean)
    .join("\n");
}

/** Posts the order to the group and returns its number. */
export async function sendOrder(
  bot: TelegramBot,
  chat: OrdersChat,
  order: Order,
  source: OrderSource = {},
) {
  const number = createOrderNumber();
  await bot.sendMessage(chat.id, formatOrder(order, number, source), {
    message_thread_id: chat.threadId,
  });
  return number;
}
