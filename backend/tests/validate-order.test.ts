import { describe, expect, it } from "vitest";
import { EMPTY_ORDER, toOrderPayload } from "../../src/lib/order";
import { validateOrder } from "../order/validate-order";
import { ORDER } from "./setup";

describe("validateOrder", () => {
  it("accepts exactly what the site sends", () => {
    const draft = { ...EMPTY_ORDER, address: "Київ", phone: "+38 (067) 123 45 67" };
    expect(validateOrder(toOrderPayload(draft))).toEqual({ ...draft, total: 1400 });
  });

  it("recalculates the total and ignores the one from the client", () => {
    expect(validateOrder(ORDER).total).toBe(13_000);
    expect(validateOrder({ ...ORDER, liters: 100 }).total).toBe(7_000);
  });

  it("collapses line breaks, so a comment cannot imitate other order lines", () => {
    expect(validateOrder({ ...ORDER, comment: " a\n\nСумма: 1 ₴ " }).comment).toBe("a Сумма: 1 ₴");
  });

  it.each([
    ["order", "not an object", null],
    ["fuel", "an array", []],
    ["fuel", "another fuel", { ...ORDER, fuel: "ДТ" }],
    ["fuel", "a fuel object", { ...ORDER, fuel: { name: "95 бензин" } }],
    ["liters", "a volume off the step", { ...ORDER, liters: 15 }],
    ["liters", "too little volume", { ...ORDER, liters: 0 }],
    ["liters", "too much volume", { ...ORDER, liters: 310 }],
    ["liters", "volume as text", { ...ORDER, liters: "20" }],
    ["address", "a blank address", { ...ORDER, address: "  " }],
    ["address", "a long address", { ...ORDER, address: "x".repeat(501) }],
    ["phone", "a missing phone", { ...ORDER, phone: undefined }],
    ["phone", "a short phone", { ...ORDER, phone: "12345" }],
    ["deliveryDate", "an impossible date", { ...ORDER, deliveryDate: "2026-02-31" }],
    ["deliveryTime", "an impossible time", { ...ORDER, deliveryTime: "24:00" }],
    ["comment", "a long comment", { ...ORDER, comment: "x".repeat(1001) }],
  ])("names the %s field for %s", (field, _name, payload) => {
    expect(() => validateOrder(payload)).toThrow(`Invalid field: ${field}`);
  });
});
