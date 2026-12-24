import { expect, it } from "vitest";
import { createOrderNumber } from "../order/order-number";

it("is short, depends only on time and does not repeat", () => {
  expect(createOrderNumber()).toMatch(/^#[0-9A-HJKMNP-TV-Z]{6}$/);
  const start = 1_800_000_000_000;
  const numbers = Array.from({ length: 10_000 }, (_, i) => createOrderNumber(start + i * 100));
  expect(new Set(numbers).size).toBe(10_000);
});
