import hmac
import json
import logging
import os
import re
import time
from datetime import date
from http.server import BaseHTTPRequestHandler

import telebot
from requests.exceptions import RequestException
from telebot.apihelper import ApiException


LOGGER = logging.getLogger(__name__)
FUEL_NAME = "95 бензин"
PRICE_PER_LITER = 70
BULK_PRICE_PER_LITER = 65
BULK_PRICE_THRESHOLD = 100
MAX_REQUEST_BYTES = 1_000_000
# No I, L, O or U, so a number is easy to read out over the phone.
ORDER_NUMBER_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"
ORDER_NUMBER_LENGTH = 6


def price_per_liter(liters):
    return BULK_PRICE_PER_LITER if liters > BULK_PRICE_THRESHOLD else PRICE_PER_LITER


def generate_order_number(timestamp=None):
    """Encode the order time in tenths of a second; the sequence repeats after 3.4 years."""
    ticks = int((time.time() if timestamp is None else timestamp) * 10)
    characters = []
    for _ in range(ORDER_NUMBER_LENGTH):
        ticks, index = divmod(ticks, len(ORDER_NUMBER_ALPHABET))
        characters.append(ORDER_NUMBER_ALPHABET[index])
    return "FB-" + "".join(reversed(characters))


def configure_shop_menu_button(bot, chat_id, web_app_url):
    menu_button = telebot.types.MenuButtonWebApp(
        text="Магазин",
        web_app=telebot.types.WebAppInfo(url=web_app_url),
    )
    try:
        configured = bot.set_chat_menu_button(chat_id=chat_id, menu_button=menu_button)
    except (ApiException, RequestException) as error:
        LOGGER.error("Failed to set Telegram shop menu button: %s", type(error).__name__)
        return
    if not configured:
        LOGGER.error("Telegram did not configure the shop menu button.")


def send_admin_message(bot, chat_id, text, message_thread_id=None):
    if message_thread_id is None:
        bot.send_message(chat_id, text)
    else:
        bot.send_message(chat_id, text, message_thread_id=message_thread_id)


def telegram_send_error_message(error):
    description = getattr(error, "description", None)
    if isinstance(error, ApiException) and isinstance(description, str) and description:
        return f"Telegram отклонил отправку: {description}"
    return "Не удалось связаться с Telegram. Проверьте настройки бота и группы."


def format_order_message(order, order_number, customer=None, local=False):
    heading = "Новый заказ FUEL BAR" if local else "Новый заказ FUEL BAR"
    lines = [
        heading,
        f"Номер заказа: {order_number}",
        f"Топливо: {order['fuel']}",
        f"Объем: {order['liters']} л",
        f"Сумма: {order['total']} ₴",
        f"Адрес: {order['address']}",
        f"Телефон: {order['phone']}",
    ]
    if customer:
        lines.append(f"Клиент: {customer}")
    if order["delivery_date"]:
        parsed_date = date.fromisoformat(order["delivery_date"])
        lines.append(f"Дата доставки: {parsed_date.strftime('%d.%m.%Y')}")
    if order["delivery_time"]:
        lines.append(f"Время доставки: {order['delivery_time']}")
    if order["comment"]:
        lines.append(f"Комментарий: {order['comment']}")
    return "\n".join(lines)


def _clean_text(value, field, limit, required=False):
    if not isinstance(value, str):
        raise ValueError(f"Некорректное поле: {field}.")
    value = " ".join(value.split())
    if required and not value:
        raise ValueError(f"Укажите поле: {field}.")
    if len(value) > limit:
        raise ValueError(f"Слишком длинное поле: {field}.")
    return value


def parse_order(payload):
    if not isinstance(payload, dict):
        raise ValueError("Некорректные данные заказа.")
    if payload.get("fuel") != FUEL_NAME:
        raise ValueError("Выбран неизвестный вид топлива.")

    liters = payload.get("liters")
    if type(liters) is not int or liters < 10 or liters > 300 or liters % 10:
        raise ValueError("Объем должен быть от 10 до 300 л с шагом 10 л.")

    address = _clean_text(payload.get("address"), "адрес", 500, required=True)
    phone = _clean_text(payload.get("phone"), "телефон", 50, required=True)
    if not 10 <= len(re.sub(r"\D", "", phone)) <= 20:
        raise ValueError("Проверьте номер телефона.")

    delivery_date = _clean_text(payload.get("deliveryDate", ""), "дата", 10)
    if delivery_date:
        try:
            if date.fromisoformat(delivery_date).isoformat() != delivery_date:
                raise ValueError
        except ValueError as error:
            raise ValueError("Некорректная дата доставки.") from error

    delivery_time = _clean_text(payload.get("deliveryTime", ""), "время", 5)
    if delivery_time and not re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d", delivery_time):
        raise ValueError("Некорректное время доставки.")

    comment = _clean_text(payload.get("comment", ""), "комментарий", 1000)
    return {
        "fuel": FUEL_NAME,
        "liters": liters,
        "total": liters * price_per_liter(liters),
        "address": address,
        "phone": phone,
        "delivery_date": delivery_date,
        "delivery_time": delivery_time,
        "comment": comment,
    }


def _send_json(handler, status, payload):
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json; charset=utf-8")
    handler.send_header("Content-Length", str(len(body)))
    handler.end_headers()
    handler.wfile.write(body)


def _handle_update(bot, update, admin_chat_id, web_app_url, admin_thread_id=None):
    message = update.get("message")
    if not isinstance(message, dict):
        return

    chat = message.get("chat")
    chat_id = chat.get("id") if isinstance(chat, dict) else None
    if type(chat_id) is not int:
        return

    text = message.get("text")
    if isinstance(text, str):
        command = text.split(maxsplit=1)[0].split("@", 1)[0]
        if command == "/start":
            if chat.get("type") != "private":
                bot.send_message(
                    chat_id,
                    "Группа подключена для уведомлений о заказах. "
                    "Для оформления заказа откройте личный чат с ботом.",
                )
                return
            keyboard = telebot.types.InlineKeyboardMarkup()
            keyboard.add(telebot.types.InlineKeyboardButton(
                "Открыть магазин",
                web_app=telebot.types.WebAppInfo(url=web_app_url),
            ))
            bot.send_message(
                chat_id,
                "FUEL BAR — выберите топливо и оформите доставку.",
                reply_markup=keyboard,
            )
            configure_shop_menu_button(bot, chat_id, web_app_url)
            return
        if command == "/id":
            thread_id = message.get("message_thread_id")
            reply_kwargs = {}
            details = f"Chat ID группы: {chat_id}"
            if type(thread_id) is int:
                details += f"\nID темы: {thread_id}"
                reply_kwargs["message_thread_id"] = thread_id
            else:
                details += "\nЧтобы получить ID темы, отправьте /id внутри неё."
            bot.send_message(chat_id, details, **reply_kwargs)
            return

    web_app_data = message.get("web_app_data")
    if not isinstance(web_app_data, dict):
        return
    if admin_chat_id is None:
        LOGGER.error("TELEGRAM_ADMIN_CHAT_ID is not configured; order notification was not sent.")
        bot.send_message(chat_id, "Прием заказов временно не настроен. Попробуйте позже.")
        return

    try:
        raw_data = web_app_data.get("data")
        if not isinstance(raw_data, str) or len(raw_data) > 10_000:
            raise ValueError("Некорректные данные заказа.")
        order = parse_order(json.loads(raw_data))
    except (ValueError, TypeError) as error:
        bot.send_message(chat_id, f"Заказ не принят: {error}")
        return

    sender = message.get("from")
    sender = sender if isinstance(sender, dict) else {}
    username = sender.get("username")
    customer_name = " ".join(
        part for part in (sender.get("first_name"), sender.get("last_name"))
        if isinstance(part, str) and part
    )
    customer = f"@{username}" if isinstance(username, str) and username else customer_name
    if not customer:
        customer = f"chat_id {chat_id}"

    order_number = generate_order_number()
    send_admin_message(
        bot,
        admin_chat_id,
        format_order_message(order, order_number, customer=customer),
        admin_thread_id,
    )
    bot.send_message(
        chat_id,
        f"Заказ принят! Номер заказа: {order_number}. Оператор свяжется с вами.",
    )


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        _send_json(self, 200, {"ok": True, "service": "FUEL BAR Telegram webhook"})

    def do_POST(self):
        bot_token = os.environ.get("TELEGRAM_BOT_TOKEN")
        webhook_secret = os.environ.get("TELEGRAM_WEBHOOK_SECRET")
        admin_chat_id_value = os.environ.get("TELEGRAM_ADMIN_CHAT_ID", "")
        admin_thread_id_value = os.environ.get("TELEGRAM_ADMIN_THREAD_ID", "").strip()
        web_app_url = os.environ.get("WEB_APP_URL", "")
        missing = [
            name for name, value in (
                ("TELEGRAM_BOT_TOKEN", bot_token),
                ("TELEGRAM_WEBHOOK_SECRET", webhook_secret),
                ("WEB_APP_URL", web_app_url),
            )
            if not value
        ]
        if missing:
            LOGGER.error("Missing Vercel environment variables: %s", ", ".join(missing))
            _send_json(self, 503, {"error": "Telegram bot is not configured."})
            return

        if not web_app_url.startswith("https://"):
            _send_json(self, 503, {"error": "WEB_APP_URL must use HTTPS."})
            return

        admin_thread_id = None
        if admin_thread_id_value:
            try:
                admin_thread_id = int(admin_thread_id_value)
                if admin_thread_id < 1:
                    raise ValueError
            except ValueError:
                LOGGER.error("TELEGRAM_ADMIN_THREAD_ID must be a positive topic ID.")
                _send_json(
                    self,
                    503,
                    {"error": "TELEGRAM_ADMIN_THREAD_ID must be a positive topic ID."},
                )
                return

        provided_secret = self.headers.get("X-Telegram-Bot-Api-Secret-Token", "")
        if not hmac.compare_digest(provided_secret, webhook_secret):
            _send_json(self, 403, {"error": "Invalid webhook secret."})
            return

        content_length = self.headers.get("Content-Length", "")
        if not content_length.isdecimal():
            _send_json(self, 411, {"error": "Content-Length is required."})
            return
        if int(content_length) > MAX_REQUEST_BYTES:
            _send_json(self, 413, {"error": "Request body is too large."})
            return

        try:
            update = json.loads(self.rfile.read(int(content_length)))
        except (json.JSONDecodeError, UnicodeDecodeError):
            _send_json(self, 400, {"error": "Invalid JSON update."})
            return
        if not isinstance(update, dict):
            _send_json(self, 400, {"error": "Invalid Telegram update."})
            return

        admin_chat_id = None
        if admin_chat_id_value:
            try:
                admin_chat_id = int(admin_chat_id_value)
            except ValueError:
                LOGGER.error("TELEGRAM_ADMIN_CHAT_ID must be a numeric chat ID.")

        bot = telebot.TeleBot(bot_token, threaded=False)
        _handle_update(bot, update, admin_chat_id, web_app_url, admin_thread_id)
        _send_json(self, 200, {"ok": True})
