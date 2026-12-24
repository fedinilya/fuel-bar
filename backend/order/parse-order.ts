import { parseIsoDate } from "../../src/lib/date-time";
import { calculatePricing, FUEL_NAME, VOLUME } from "../../src/lib/pricing";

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

function readText(value: unknown, field: string, limit: number, isRequired = false) {
  if (typeof value !== "string") throw new InvalidOrderError(`Некорректное поле: ${field}.`);
  const text = value.trim().replace(/\s+/g, " ");
  if (isRequired && !text) throw new InvalidOrderError(`Укажите поле: ${field}.`);
  if (text.length > limit) throw new InvalidOrderError(`Слишком длинное поле: ${field}.`);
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

  const address = readText(data.address, "адрес", 500, true);
  const phone = readText(data.phone, "телефон", 50, true);
  const phoneDigits = phone.replace(/\D/g, "").length;
  if (phoneDigits < 10 || phoneDigits > 20) {
    throw new InvalidOrderError("Проверьте номер телефона.");
  }

  const deliveryDate = readText(date, "дата", 10);
  if (deliveryDate && !parseIsoDate(deliveryDate)) {
    throw new InvalidOrderError("Некорректная дата доставки.");
  }
  const deliveryTime = readText(time, "время", 5);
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
    comment: readText(comment, "комментарий", 1000),
  };
}
