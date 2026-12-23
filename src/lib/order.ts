import { toIsoDate, toTime } from "@/lib/date-time";
import { isCompletePhone } from "@/lib/phone";
import { calculatePricing } from "@/lib/pricing";

/** The only fuel on sale. The API matches this exact string, so it is never translated. */
const FUEL_API_NAME = "95 бензин";

export const VOLUME = { min: 10, max: 300, step: 10 } as const;

export interface OrderDraft {
  liters: number;
  address: string;
  phone: string;
  /** `YYYY-MM-DD`, or empty when the customer has no preference. */
  deliveryDate: string;
  /** `HH:MM`, or empty when the customer has no preference. */
  deliveryTime: string;
  comment: string;
}

export type OrderFieldError = "addressRequired" | "phoneIncomplete" | "dateInPast" | "timeInPast";
export type OrderErrors = Partial<Record<keyof OrderDraft, OrderFieldError>>;

export const EMPTY_ORDER: OrderDraft = {
  liters: 20,
  address: "",
  phone: "",
  deliveryDate: "",
  deliveryTime: "",
  comment: "",
};

/** Fields in the order they appear on screen, used to focus the first invalid one. */
export const VALIDATED_FIELDS = ["address", "phone", "deliveryDate", "deliveryTime"] as const;

export function validateOrder(order: OrderDraft, now = new Date()): OrderErrors {
  const errors: OrderErrors = {};
  const today = toIsoDate(now);

  if (!order.address.trim()) errors.address = "addressRequired";
  if (!isCompletePhone(order.phone)) errors.phone = "phoneIncomplete";
  if (order.deliveryDate && order.deliveryDate < today) errors.deliveryDate = "dateInPast";
  if (order.deliveryDate === today && order.deliveryTime && order.deliveryTime < toTime(now)) {
    errors.deliveryTime = "timeInPast";
  }
  return errors;
}

export function toOrderPayload(order: OrderDraft) {
  return {
    ...order,
    fuel: FUEL_API_NAME,
    totalPrice: calculatePricing(order.liters).total,
    address: order.address.trim(),
    comment: order.comment.trim(),
  };
}
