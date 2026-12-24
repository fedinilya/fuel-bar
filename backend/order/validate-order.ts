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

/** The site checks orders too, so this mostly means a request made without it. */
export class InvalidOrderError extends Error {
  constructor(field: string) {
    super(`Invalid field: ${field}`);
  }
}

function validateText(value: unknown = "", field: string, limit: number, isRequired = false) {
  if (typeof value !== "string") throw new InvalidOrderError(field);
  const text = value.trim().replace(/\s+/g, " ");
  if (text.length > limit || (isRequired && !text)) throw new InvalidOrderError(field);
  return text;
}

/** Checks untrusted order data. The total is always recalculated here. */
export function validateOrder(payload: unknown): Order {
  if (typeof payload !== "object" || payload === null) throw new InvalidOrderError("order");
  const data = payload as Record<string, unknown>;
  if (data.fuel !== FUEL_NAME) throw new InvalidOrderError("fuel");

  const { liters } = data;
  if (
    typeof liters !== "number" ||
    !(liters >= VOLUME.min && liters <= VOLUME.max) ||
    liters % VOLUME.step !== 0
  ) {
    throw new InvalidOrderError("liters");
  }

  const phone = validateText(data.phone, "phone", 50, true);
  const phoneDigits = phone.replace(/\D/g, "").length;
  if (phoneDigits < 10 || phoneDigits > 20) throw new InvalidOrderError("phone");

  const deliveryDate = validateText(data.deliveryDate, "deliveryDate", 10);
  if (deliveryDate && !parseIsoDate(deliveryDate)) throw new InvalidOrderError("deliveryDate");

  const deliveryTime = validateText(data.deliveryTime, "deliveryTime", 5);
  if (deliveryTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(deliveryTime)) {
    throw new InvalidOrderError("deliveryTime");
  }

  return {
    liters,
    total: calculatePricing(liters).total,
    address: validateText(data.address, "address", 500, true),
    phone,
    deliveryDate,
    deliveryTime,
    comment: validateText(data.comment, "comment", 1000),
  };
}
