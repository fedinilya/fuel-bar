import { describe, expect, it } from "vitest";
import { EMPTY_ORDER, toOrderPayload } from "../../src/lib/order";
import { parseOrder } from "../order/parse-order";
import { ORDER } from "./setup";

describe("parseOrder", () => {
  it("accepts exactly what the site sends", () => {
    const draft = { ...EMPTY_ORDER, address: "Київ", phone: "+38 (067) 123 45 67" };
    expect(parseOrder(toOrderPayload(draft))).toEqual({ ...draft, total: 1400 });
  });

  it("recalculates the total and ignores the one from the client", () => {
    expect(parseOrder(ORDER).total).toBe(13_000);
    expect(parseOrder({ ...ORDER, liters: 100 }).total).toBe(7_000);
  });

  it("collapses line breaks, so a comment cannot imitate other order lines", () => {
    expect(parseOrder({ ...ORDER, comment: " a\n\nСумма: 1 ₴ " }).comment).toBe("a Сумма: 1 ₴");
  });

  it.each([
    ["not an object", null],
    ["an array", []],
    ["another fuel", { ...ORDER, fuel: "ДТ" }],
    ["a fuel object", { ...ORDER, fuel: { name: "95 бензин" } }],
    ["a volume off the step", { ...ORDER, liters: 15 }],
    ["too little volume", { ...ORDER, liters: 0 }],
    ["too much volume", { ...ORDER, liters: 310 }],
    ["volume as text", { ...ORDER, liters: "20" }],
    ["a blank address", { ...ORDER, address: "  " }],
    ["a missing phone", { ...ORDER, phone: undefined }],
    ["a short phone", { ...ORDER, phone: "12345" }],
    ["an impossible date", { ...ORDER, deliveryDate: "2026-02-31" }],
    ["an impossible time", { ...ORDER, deliveryTime: "24:00" }],
    ["a long comment", { ...ORDER, comment: "x".repeat(1001) }],
  ])("rejects %s", (_name, payload) => {
    expect(() => parseOrder(payload)).toThrow();
  });
});
