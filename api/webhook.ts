import { createHash, timingSafeEqual } from "node:crypto";
import { handleUpdate, type TelegramUpdate } from "../backend/bot";

const hash = (value: string) => createHash("sha256").update(value).digest();

function isFromTelegram(request: Request) {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
  const provided = request.headers.get("X-Telegram-Bot-Api-Secret-Token");
  return Boolean(expected && provided && timingSafeEqual(hash(expected), hash(provided)));
}

/** Receives bot messages. On an error Vercel answers 500 and Telegram retries later. */
export async function POST(request: Request) {
  if (!isFromTelegram(request)) {
    return Response.json({ error: "Invalid webhook secret." }, { status: 403 });
  }
  await handleUpdate((await request.json()) as TelegramUpdate);
  return Response.json({ ok: true });
}
