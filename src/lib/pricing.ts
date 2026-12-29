// Used by both the site and the backend, so it must not import browser code or "@/" aliases.

/** The only fuel on sale. The site sends this exact string, so it is never translated. */
export const FUEL_NAME = "95 бензин";

export const VOLUME = { min: 10, max: 300, step: 10 } as const;

export const STANDARD_PRICE_PER_LITER = 70;
export const BULK_PRICE_PER_LITER = 65;
export const BULK_PRICE_THRESHOLD = 100;

export function calculatePricing(liters: number) {
  const isBulk = liters >= BULK_PRICE_THRESHOLD;
  const pricePerLiter = isBulk ? BULK_PRICE_PER_LITER : STANDARD_PRICE_PER_LITER;

  return {
    isBulk,
    pricePerLiter,
    total: liters * pricePerLiter,
    savings: liters * (STANDARD_PRICE_PER_LITER - pricePerLiter),
  };
}
