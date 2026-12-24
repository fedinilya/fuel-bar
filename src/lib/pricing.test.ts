import { expect, it } from "vitest";
import { calculatePricing } from "@/lib/pricing";

it("applies the bulk price only above 100 liters", () => {
  expect(calculatePricing(100)).toMatchObject({ total: 7000, savings: 0 });
  expect(calculatePricing(110)).toMatchObject({ total: 7150, savings: 550 });
});
