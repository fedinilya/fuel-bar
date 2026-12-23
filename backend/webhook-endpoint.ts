import { createHash, timingSafeEqual } from "node:crypto";
import { handleUpdate, type TelegramUpdate } from "./bot";
import { ConfigError, readOrdersChat, requireEnv, type Env } from "./config";
import { TelegramBot } from "./telegram";

function isSameSecret(provided: string, expected: string) {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(provided), hash(expected));
}

export async function handleWebhookRequest(
  request: Request,
  env: Env = process.env,
): Promise<Response> {
  try {
    const config = requireEnv(env, [
      "TELEGRAM_BOT_TOKEN",
      "TELEGRAM_WEBHOOK_SECRET",
      "WEB_APP_URL",
    ]);
    const secret = request.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "";
    if (!isSameSecret(secret, config.TELEGRAM_WEBHOOK_SECRET)) {
      return Response.json({ error: "Invalid webhook secret." }, { status: 403 });
    }

    const update = (await request.json().catch(() => null)) as TelegramUpdate | null;
    if (typeof update !== "object" || update === null) {
      return Response.json({ error: "Invalid Telegram update." }, { status: 400 });
    }

    await handleUpdate(update, {
      bot: new TelegramBot(config.TELEGRAM_BOT_TOKEN),
      webAppUrl: config.WEB_APP_URL,
      ordersChat: readOrdersChat(env),
    });
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof ConfigError) {
      return Response.json({ error: "Telegram bot is not configured." }, { status: 503 });
    }
    // A failure status makes Telegram deliver the update again later.
    console.error("Telegram update failed:", error);
    return Response.json({ error: "Update was not processed." }, { status: 500 });
  }
}
