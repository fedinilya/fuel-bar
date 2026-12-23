/** IMask pattern: `0` is any digit, while the escaped `\\0` is the literal leading zero. */
export const PHONE_MASK = "+38 (\\000) 000 00 00";
export const PHONE_PLACEHOLDER = "+38 (0XX) XXX XX XX";

const PHONE_DIGITS = 12;

export function isCompletePhone(value: string) {
  return value.replace(/\D/g, "").length === PHONE_DIGITS;
}
