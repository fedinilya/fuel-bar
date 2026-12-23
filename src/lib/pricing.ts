export const STANDARD_PRICE_PER_LITER = 70;
export const BULK_PRICE_PER_LITER = 65;
export const BULK_PRICE_THRESHOLD = 100;

export function getPricePerLiter(liters: number) {
  return liters > BULK_PRICE_THRESHOLD
    ? BULK_PRICE_PER_LITER
    : STANDARD_PRICE_PER_LITER;
}
