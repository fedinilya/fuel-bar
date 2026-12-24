import IMask from "imask";
import { describe, expect, it } from "vitest";
import { matchLanguage } from "@/i18n/language";
import { firstAvailableTime, parseIsoDate, toIsoDate } from "@/lib/date-time";
import { EMPTY_ORDER, toOrderPayload, validateOrder } from "@/lib/order";
import { isCompletePhone, PHONE_MASK } from "@/lib/phone";
import { calculatePricing } from "@/lib/pricing";

describe("phone mask", () => {
  it.each(["0671234567", "671234567", "380671234567", "+380671234567", "+38 (067) 123-45-67"])(
    "accepts %s pasted or typed",
    (input) => {
      const pasted = IMask.createMask({ mask: PHONE_MASK });
      pasted.resolve(input, { input: true });
      expect(pasted.value).toBe("+38 (067) 123 45 67");
      expect(isCompletePhone(pasted.value)).toBe(true);

      const typed = IMask.createMask({ mask: PHONE_MASK });
      for (const character of input) {
        typed.splice(typed.value.length, 0, character, "NONE", { input: true, raw: true });
      }
      expect(typed.value).toBe("+38 (067) 123 45 67");
    },
  );

  it("does not treat a partial number as complete", () => {
    expect(isCompletePhone("+38 (067) 123")).toBe(false);
  });
});

describe("dates and times", () => {
  it("round-trips local dates and rejects impossible ones", () => {
    expect(toIsoDate(parseIsoDate("2026-12-25")!)).toBe("2026-12-25");
    expect(parseIsoDate("2026-02-31")).toBeUndefined();
  });

  it("finds the next selectable time slot", () => {
    expect(firstAvailableTime("14:56")).toBe("15:00");
    expect(firstAvailableTime("14:55")).toBe("14:55");
    expect(firstAvailableTime("23:56")).toBeUndefined();
  });
});

describe("orders", () => {
  const now = new Date(2026, 11, 24, 15, 0);
  const valid = { ...EMPTY_ORDER, address: " Київ ", phone: "+38 (067) 123 45 67" };

  it("applies the bulk price only above 100 liters", () => {
    expect(calculatePricing(100)).toMatchObject({ total: 7000, savings: 0 });
    expect(calculatePricing(110)).toMatchObject({ total: 7150, savings: 550 });
  });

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

describe("matchLanguage", () => {
  it("uses the first supported tag and falls back to Ukrainian", () => {
    expect(matchLanguage([null, "ru-RU", "uk"])).toBe("ru");
    expect(matchLanguage(["en-US", "uk-UA"])).toBe("uk");
    expect(matchLanguage(["en-US"])).toBe("uk");
  });
});
