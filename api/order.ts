import { InvalidOrderError } from "../backend/order/validate-order";
import { isFromShop } from "../backend/request-origin";
import { placeOrder } from "../backend/services/order-service";
import { TelegramError } from "../backend/services/telegram-service";

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

export async function POST(request: Request) {
  if (!isFromShop(request)) return fail(403, "Сайт не авторизован для отправки заявок.");

  try {
    const orderNumber = await placeOrder(await request.json());
    return Response.json({ ok: true, orderNumber });
  } catch (error) {
    if (error instanceof InvalidOrderError || error instanceof SyntaxError) {
      console.warn("Order rejected:", error.message);
      return fail(400, error.message);
    }

    console.error("Order was not sent:", error);
    if (error instanceof TelegramError) {
      return fail(502, `Telegram отклонил отправку: ${error.message}`);
    }
    return fail(500, "Не удалось передать заказ в Telegram.");
  }
}
