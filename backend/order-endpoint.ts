import { ConfigError, readOrdersChat, requireEnv, type Env } from "./config";
import { InvalidOrderError, parseOrder, sendOrder } from "./order";
import { TelegramBot, TelegramError } from "./telegram";

const MAX_BODY_BYTES = 10_000;

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

function isShopOrigin(origin: string | null, webAppUrl: string) {
  if (!origin?.startsWith("https://") || !URL.canParse(webAppUrl)) return false;
  return origin === new URL(webAppUrl).origin;
}

interface OrderEndpointOptions {
  /** Set only by the dev server, whose origin differs from WEB_APP_URL. */
  isLocal?: boolean;
}

export async function handleOrderRequest(
  request: Request,
  env: Env = process.env,
  { isLocal = false }: OrderEndpointOptions = {},
): Promise<Response> {
  try {
    const { TELEGRAM_BOT_TOKEN, WEB_APP_URL } = requireEnv(env, [
      "TELEGRAM_BOT_TOKEN",
      "TELEGRAM_ADMIN_CHAT_ID",
      "WEB_APP_URL",
    ]);
    if (!isLocal && !isShopOrigin(request.headers.get("Origin"), WEB_APP_URL)) {
      return fail(403, "Сайт не авторизован для отправки заявок.");
    }
    if (!request.headers.get("Content-Type")?.startsWith("application/json")) {
      return fail(415, "Ожидается JSON-заказ.");
    }

    const body = await request.text();
    if (Buffer.byteLength(body) > MAX_BODY_BYTES) return fail(413, "Заказ слишком большой.");

    const chat = readOrdersChat(env)!;
    const order = parseOrder(JSON.parse(body));
    const orderNumber = await sendOrder(new TelegramBot(TELEGRAM_BOT_TOKEN), chat, order, {
      isLocal,
    });
    return Response.json({ ok: true, orderNumber });
  } catch (error) {
    if (error instanceof ConfigError) return fail(503, error.message);
    if (error instanceof InvalidOrderError) return fail(400, error.message);
    if (error instanceof SyntaxError) return fail(400, "Некорректный JSON-заказ.");

    console.error("Telegram order send failed:", error);
    return fail(
      502,
      error instanceof TelegramError
        ? `Telegram отклонил отправку: ${error.description}`
        : "Не удалось связаться с Telegram. Проверьте настройки бота и группы.",
    );
  }
}
