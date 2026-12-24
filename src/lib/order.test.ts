import { describe, expect, it } from "vitest";
import { EMPTY_ORDER, toOrderPayload, validateOrder } from "@/lib/order";

describe("orders", () => {
  const now = new Date(2026, 11, 24, 15, 0);
  const valid = { ...EMPTY_ORDER, address: " Київ ", phone: "+38 (067) 123 45 67" };

  it("sends the fuel as the exact string the API expects", () => {
    expect(toOrderPayload(valid)).toMatchObject({
      fuel: "95 бензин",
      liters: 20,
      totalPrice: 1400,
      address: "Київ",
    });
  });

  it("reports every invalid field at once", () => {
    expect(validateOrder(EMPTY_ORDER, now)).toEqual({
      address: "addressRequired",
      phone: "phoneIncomplete",
    });
    expect(validateOrder(valid, now)).toEqual({});
  });

  it("rejects past dates, and past times only for today", () => {
    const at = (deliveryDate: string, deliveryTime: string) =>
      validateOrder({ ...valid, deliveryDate, deliveryTime }, now);
    expect(at("2026-12-23", "")).toEqual({ deliveryDate: "dateInPast" });
    expect(at("2026-12-24", "14:55")).toEqual({ deliveryTime: "timeInPast" });
    expect(at("2026-12-25", "14:55")).toEqual({});
  });
});
