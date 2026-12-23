import { describe, expect, it } from "vitest";
import {
  formatDateWithoutYear,
  isoToLocalDate,
  isValidTimeMask,
  maskPhone,
} from "./masks";
import { getPricePerLiter } from "./pricing";

describe("input formatting and pricing", () => {
  it("formats and validates Ukrainian phone numbers", () => {
    expect(maskPhone("0671234567")).toBe("+38 (067) 123-45-67");
    expect(maskPhone("+380671234567")).toBe("+38 (067) 123-45-67");
    expect(maskPhone("067123")).toBe("+38 (067) 123");
  });

  it("keeps the selected date's year internally but displays only day and month", () => {
    expect(formatDateWithoutYear("2026-12-25")).toBe("25.12");
    expect(isoToLocalDate("2026-12-25")?.getFullYear()).toBe(2026);
    expect(isoToLocalDate("2026-02-31")).toBeNull();
  });

  it("accepts only valid 24-hour time picker values", () => {
    expect(isValidTimeMask("18:30")).toBe(true);
    expect(isValidTimeMask("24:00")).toBe(false);
    expect(isValidTimeMask("18:60")).toBe(false);
  });

  it("applies the bulk price only above 100 liters", () => {
    expect(getPricePerLiter(100)).toBe(70);
    expect(getPricePerLiter(101)).toBe(65);
  });
});
