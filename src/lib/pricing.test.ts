import { expect, it } from "vitest";
import { calculatePricing } from "@/lib/pricing";

it("applies the bulk price from 100 liters", () => {
  expect(calculatePricing(90)).toMatchObject({ total: 6300, savings: 0 });
  expect(calculatePricing(100)).toMatchObject({ total: 6500, savings: 500 });
  expect(calculatePricing(110)).toMatchObject({ total: 7150, savings: 550 });
});
