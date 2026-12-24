import { createHash, timingSafeEqual } from "node:crypto";
import { config } from "./config";

/** Browsers always send Origin with POST, so other sites cannot order on a visitor's behalf. */
export function isFromShop({ headers }: Request) {
  const origin = headers.get("Origin") ?? "";
  return URL.canParse(origin) && new URL(origin).host === headers.get("Host");
}

const hash = (value: string) => createHash("sha256").update(value).digest();

/** Telegram repeats the secret that was set together with the webhook. */
export function isFromTelegram({ headers }: Request) {
  const provided = headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "";
  return timingSafeEqual(hash(provided), hash(config.webhookSecret));
}
