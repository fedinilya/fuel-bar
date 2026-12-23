import json
import logging
import os
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlsplit

import telebot
from requests.exceptions import RequestException
from telebot.apihelper import ApiException

from api.webhook import (
    _send_json,
    format_order_message,
    generate_order_number,
    parse_order,
    send_admin_message,
    telegram_send_error_message,
)


LOGGER = logging.getLogger(__name__)
MAX_REQUEST_BYTES = 10_000


def is_allowed_origin(origin, web_app_url):
    try:
        parsed = urlsplit(web_app_url)
    except ValueError:
        return False
    if (
        parsed.scheme != "https"
        or not parsed.netloc
        or parsed.path not in ("", "/")
        or parsed.query
        or parsed.fragment
        or parsed.username
        or parsed.password
    ):
        return False
    return origin == f"{parsed.scheme}://{parsed.netloc}"


def submit_order(bot, admin_chat_id, payload, admin_thread_id=None):
    order = parse_order(payload)
    order_number = generate_order_number()
    send_admin_message(
        bot,
        admin_chat_id,
        format_order_message(order, order_number),
        admin_thread_id,
    )
    return order_number


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        _send_json(self, 405, {"error": "Use POST to submit an order."})

    def do_POST(self):
        bot_token = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
        admin_chat_id_value = os.environ.get("TELEGRAM_ADMIN_CHAT_ID", "").strip()
        admin_thread_id_value = os.environ.get("TELEGRAM_ADMIN_THREAD_ID", "").strip()
        web_app_url = os.environ.get("WEB_APP_URL", "").strip()
        missing = [
            name for name, value in (
                ("TELEGRAM_BOT_TOKEN", bot_token),
                ("TELEGRAM_ADMIN_CHAT_ID", admin_chat_id_value),
                ("WEB_APP_URL", web_app_url),
            )
            if not value
        ]
        if missing:
            LOGGER.error("Missing Vercel order settings: %s", ", ".join(missing))
            _send_json(
                self,
                503,
                {"error": "Прием заказов не настроен. Проверьте переменные Vercel."},
            )
            return

        if not is_allowed_origin(self.headers.get("Origin", ""), web_app_url):
            _send_json(self, 403, {"error": "Сайт не авторизован для отправки заявок."})
            return

        if not self.headers.get("Content-Type", "").startswith("application/json"):
            _send_json(self, 415, {"error": "Ожидается JSON-заказ."})
            return

        content_length = self.headers.get("Content-Length", "")
        if not content_length.isdecimal() or len(content_length) > 10:
            _send_json(self, 411, {"error": "Требуется корректный Content-Length."})
            return
        if int(content_length) > MAX_REQUEST_BYTES:
            _send_json(self, 413, {"error": "Заказ слишком большой."})
            return

        try:
            payload = json.loads(self.rfile.read(int(content_length)))
        except (json.JSONDecodeError, UnicodeDecodeError):
            _send_json(self, 400, {"error": "Некорректный JSON-заказ."})
            return

        try:
            admin_chat_id = int(admin_chat_id_value)
        except ValueError:
            LOGGER.error("TELEGRAM_ADMIN_CHAT_ID must be numeric.")
            _send_json(self, 503, {"error": "Некорректно настроен чат для заказов."})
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
                    {"error": "Некорректно настроен ID темы заказов."},
                )
                return

        try:
            bot = telebot.TeleBot(bot_token, threaded=False)
            order_number = submit_order(bot, admin_chat_id, payload, admin_thread_id)
        except (ValueError, TypeError) as error:
            _send_json(self, 400, {"error": str(error)})
            return
        except (ApiException, RequestException) as error:
            error_message = telegram_send_error_message(error)
            LOGGER.error("Telegram order send failed: %s", error_message)
            _send_json(
                self,
                502,
                {"error": error_message},
            )
            return

        _send_json(self, 200, {"ok": True, "orderNumber": order_number})

    def log_message(self, format_string, *args):
        LOGGER.info("Vercel order API: %s", format_string % args)
