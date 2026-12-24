import { isFromTelegram } from "../backend/request-origin";
import { handleUpdate, type TelegramUpdate } from "../backend/services/bot-service";

/** Receives bot messages. On an error Vercel answers 500 and Telegram retries later. */
export async function POST(request: Request) {
  if (!isFromTelegram(request)) {
    return Response.json({ error: "Invalid webhook secret." }, { status: 403 });
  }
  await handleUpdate((await request.json()) as TelegramUpdate);
  return Response.json({ ok: true });
}
