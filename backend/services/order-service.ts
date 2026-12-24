import { config } from "../config";
import { formatOrder } from "../order/order-message";
import { createOrderNumber } from "../order/order-number";
import { validateOrder } from "../order/validate-order";
import { sendMessage } from "./telegram-service";

/** Checks the customer's data, posts the order to the group and returns its number. */
export async function placeOrder(payload: unknown) {
  const order = validateOrder(payload);
  const number = createOrderNumber();
  await sendMessage(config.ordersChatId, formatOrder(order, number), {
    message_thread_id: config.ordersThreadId,
    parse_mode: "HTML",
  });
  return number;
}
