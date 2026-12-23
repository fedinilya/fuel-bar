// Keep in sync with api/webhook.py, which recalculates every total.
export const STANDARD_PRICE_PER_LITER = 70;
export const BULK_PRICE_PER_LITER = 65;
export const BULK_PRICE_THRESHOLD = 100;

export function calculatePricing(liters: number) {
  const isBulk = liters > BULK_PRICE_THRESHOLD;
  const pricePerLiter = isBulk ? BULK_PRICE_PER_LITER : STANDARD_PRICE_PER_LITER;

  return {
    isBulk,
    pricePerLiter,
    total: liters * pricePerLiter,
    savings: liters * (STANDARD_PRICE_PER_LITER - pricePerLiter),
  };
}
