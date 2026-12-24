import { parseIsoDate } from "../../src/lib/date-time";
import { FUEL_NAME } from "../../src/lib/pricing";
import { config } from "../config";
import type { Order } from "./validate-order";

/** Customers' text goes into an HTML message, so it must not be read as markup. */
function escapeHtml(text: string) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/** Telegram makes a number tappable only when it is written without spaces and brackets. */
function formatPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return /^380\d{9}$/.test(digits) ? `+${digits}` : escapeHtml(phone);
}

function formatDelivery({ deliveryDate, deliveryTime }: Order) {
  const date = parseIsoDate(deliveryDate)?.toLocaleDateString("ru-RU", {
    weekday: "short",
    day: "numeric",
    month: "long",
  });
  return [date, deliveryTime].filter(Boolean).join(", ") || "Любое время";
}

/** The message for the orders group, in Telegram HTML. */
export function formatOrder(order: Order, number: string) {
  const title = config.isLocal ? "🧪 Тестовый заказ" : "🆕 Новый заказ";
  const lines = [
    `<b>${title}</b> ${number}`,
    "",
    `⛽️ <b>${FUEL_NAME} — ${order.liters} л</b>`,
    `💰 <b>${order.total.toLocaleString("ru-RU")} ₴</b>`,
    "",
    `📍 ${escapeHtml(order.address)}`,
    `📞 ${formatPhone(order.phone)}`,
    `🕒 ${formatDelivery(order)}`,
  ];
  if (order.comment) lines.push("", `💬 <i>${escapeHtml(order.comment)}</i>`);
  return lines.join("\n");
}
