import { InvalidOrderError, parseOrder, sendOrder } from "../backend/order";
import { TelegramError } from "../backend/telegram";

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

/** Browsers always send Origin with POST, so other sites cannot order on a visitor's behalf. */
function isFromShop({ headers }: Request) {
  const origin = headers.get("Origin") ?? "";
  return URL.canParse(origin) && new URL(origin).host === headers.get("Host");
}

export async function POST(request: Request) {
  if (!isFromShop(request)) return fail(403, "Сайт не авторизован для отправки заявок.");

  try {
    const order = parseOrder(await request.json());
    const orderNumber = await sendOrder(order);
    return Response.json({ ok: true, orderNumber });
  } catch (error) {
    if (error instanceof InvalidOrderError) return fail(400, error.message);
    if (error instanceof SyntaxError) return fail(400, "Некорректный JSON-заказ.");

    console.error("Order was not sent:", error);
    if (error instanceof TelegramError) {
      return fail(502, `Telegram отклонил отправку: ${error.message}`);
    }
    return fail(500, "Не удалось передать заказ в Telegram.");
  }
}
