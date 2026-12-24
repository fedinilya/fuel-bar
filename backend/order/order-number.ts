// No I, L, O or U, so a number is easy to read out over the phone.
const NUMBER_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const NUMBER_LENGTH = 6;

/**
 * Encodes the order time in tenths of a second; the sequence repeats after 3.4 years.
 * The "#" makes it a Telegram hashtag, so a tap finds every message about the order.
 */
export function createOrderNumber(timestampMs = Date.now()) {
  let ticks = Math.floor(timestampMs / 100);
  let number = "";
  for (let position = 0; position < NUMBER_LENGTH; position++) {
    number = NUMBER_ALPHABET[ticks % NUMBER_ALPHABET.length] + number;
    ticks = Math.floor(ticks / NUMBER_ALPHABET.length);
  }
  return `#${number}`;
}
