import argparse
import getpass
import json
import logging
import mimetypes
import os
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

import telebot
from requests.exceptions import RequestException
from telebot.apihelper import ApiException

PROJECT_ROOT = Path(__file__).resolve().parents[1]
WEB_ROOT = PROJECT_ROOT / "www"
sys.path.insert(0, str(PROJECT_ROOT))

from api.webhook import (
    configure_shop_menu_button,
    format_order_message,
    generate_order_number,
    parse_order,
    send_admin_message,
    telegram_send_error_message,
)


LOGGER = logging.getLogger("fuel_bar_bot")


def load_local_settings():
    settings_path = PROJECT_ROOT / ".env.local"
    if not settings_path.is_file():
        return

    local_names = {
        "TELEGRAM_ADMIN_CHAT_ID": "TELEGRAM_ADMIN_CHAT_ID",
        "TELEGRAM_ADMIN_THREAD_ID": "TELEGRAM_ADMIN_THREAD_ID",
        "TELEGRAM_BOT_TOKEN": "TELEGRAM_BOT_TOKEN",
        "TG_TOKEN": "TELEGRAM_BOT_TOKEN",
        "WEB_APP_URL": "WEB_APP_URL",
    }
    for line in settings_path.read_text(encoding="utf-8").splitlines():
        key, separator, value = line.partition("=")
        setting = local_names.get(key.strip().upper())
        if separator and setting:
            os.environ.setdefault(setting, value.strip().strip("\"'"))


def notify_local_order(bot, admin_chat_id, order, order_number=None, admin_thread_id=None):
    order_number = order_number or generate_order_number()
    send_admin_message(
        bot,
        admin_chat_id,
        format_order_message(order, order_number, local=True),
        admin_thread_id,
    )
    return order_number


def start_local_site(bot, admin_chat_id, admin_thread_id=None):
    if not (WEB_ROOT / "index.html").is_file():
        raise SystemExit("Build the website first by running npm run build.")

    class LocalSiteHandler(BaseHTTPRequestHandler):
        allowed_hosts = {"127.0.0.1:8765", "localhost:8765"}
        allowed_origins = {"http://127.0.0.1:8765", "http://localhost:8765"}

        def _send_json(self, status, payload):
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            if self.headers.get("Host", "").lower() not in self.allowed_hosts:
                self._send_json(403, {"error": "Use http://127.0.0.1:8765."})
                return

            relative_path = unquote(urlsplit(self.path).path).lstrip("/")
            candidate = (WEB_ROOT / relative_path).resolve()
            web_root = WEB_ROOT.resolve()
            if relative_path == "":
                candidate = web_root / "index.html"
            if (
                candidate == web_root
                or web_root not in candidate.parents
                or not candidate.is_file()
            ):
                self._send_json(404, {"error": "Not found."})
                return

            content_type = mimetypes.guess_type(candidate.name)[0] or "application/octet-stream"
            body = candidate.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", f"{content_type}; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            self.wfile.write(body)

        def do_POST(self):
            if urlsplit(self.path).path != "/api/order":
                self._send_json(404, {"error": "Not found."})
                return
            if (
                self.headers.get("Host", "").lower() not in self.allowed_hosts
                or self.headers.get("Origin") not in self.allowed_origins
            ):
                self._send_json(403, {"error": "Request origin is not allowed."})
                return
            if not self.headers.get("Content-Type", "").startswith("application/json"):
                self._send_json(415, {"error": "Expected a JSON order."})
                return

            content_length = self.headers.get("Content-Length", "")
            if not content_length.isdecimal():
                self._send_json(411, {"error": "Content-Length is required."})
                return
            if int(content_length) > 10_000:
                self._send_json(413, {"error": "Order is too large."})
                return

            try:
                order = parse_order(json.loads(self.rfile.read(int(content_length))))
            except (ValueError, TypeError) as error:
                self._send_json(400, {"error": str(error)})
                return
            if admin_chat_id is None:
                self._send_json(503, {"error": "TELEGRAM_ADMIN_CHAT_ID is not configured."})
                return

            try:
                order_number = notify_local_order(
                    bot,
                    admin_chat_id,
                    order,
                    admin_thread_id=admin_thread_id,
                )
            except (ApiException, RequestException) as error:
                error_message = telegram_send_error_message(error)
                LOGGER.error("Telegram order send failed: %s", error_message)
                self._send_json(502, {"error": error_message})
                return

            self._send_json(200, {"ok": True, "orderNumber": order_number})

        def log_message(self, format_string, *args):
            LOGGER.info("Local site: %s", format_string % args)

    try:
        server = ThreadingHTTPServer(("127.0.0.1", 8765), LocalSiteHandler)
    except OSError as error:
        raise SystemExit("Cannot start the local site on port 8765.") from error
    server.daemon_threads = True
    server_thread = threading.Thread(target=server.serve_forever, daemon=True)
    server_thread.start()
    return server


def main():
    parser = argparse.ArgumentParser(description="Run the FUEL BAR Telegram bot locally.")
    parser.add_argument(
        "--switch-to-local",
        action="store_true",
        help="Remove an existing Telegram webhook before starting polling.",
    )
    args = parser.parse_args()

    load_local_settings()
    token = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
    if not token:
        token = getpass.getpass("Введите новый токен бота (ввод скрыт): ").strip()
    if not token:
        raise SystemExit("Токен не введен; бот не запущен.")

    web_app_url = os.environ.get("WEB_APP_URL", "").strip()
    admin_chat_id_value = os.environ.get("TELEGRAM_ADMIN_CHAT_ID", "").strip()
    admin_thread_id_value = os.environ.get("TELEGRAM_ADMIN_THREAD_ID", "").strip()
    admin_chat_id = None
    if admin_chat_id_value:
        try:
            admin_chat_id = int(admin_chat_id_value)
        except ValueError as error:
            raise SystemExit("TELEGRAM_ADMIN_CHAT_ID must be a numeric chat ID.") from error

    admin_thread_id = None
    if admin_thread_id_value:
        try:
            admin_thread_id = int(admin_thread_id_value)
            if admin_thread_id < 1:
                raise ValueError
        except ValueError as error:
            raise SystemExit("TELEGRAM_ADMIN_THREAD_ID must be a positive topic ID.") from error

    bot = telebot.TeleBot(token, threaded=False)
    webhook_url = bot.get_webhook_info().url
    if webhook_url:
        if not args.switch_to_local:
            raise SystemExit(
                "A Telegram webhook is active. Use --switch-to-local to remove it "
                "and switch delivery to this local bot."
            )
        if not bot.remove_webhook(drop_pending_updates=False):
            raise SystemExit("Telegram could not remove the existing webhook.")

    @bot.message_handler(commands=["start"])
    def handle_start(message):
        if message.chat.type != "private":
            bot.send_message(
                message.chat.id,
                "Группа подключена для уведомлений о заказах. "
                "Для оформления заказа откройте личный чат с ботом.",
            )
            return
        if not web_app_url.startswith("https://"):
            bot.send_message(message.chat.id, "Ссылка на приложение пока не настроена.")
            return

        keyboard = telebot.types.InlineKeyboardMarkup()
        keyboard.add(telebot.types.InlineKeyboardButton(
            "Открыть магазин",
            web_app=telebot.types.WebAppInfo(url=web_app_url),
        ))
        bot.send_message(
            message.chat.id,
            "FUEL BAR — выберите топливо и оформите доставку.",
            reply_markup=keyboard,
        )
        configure_shop_menu_button(bot, message.chat.id, web_app_url)

    @bot.message_handler(commands=["id"])
    def handle_chat_id(message):
        thread_id = getattr(message, "message_thread_id", None)
        reply_kwargs = {}
        details = f"Chat ID группы: {message.chat.id}"
        if isinstance(thread_id, int):
            details += f"\nID темы: {thread_id}"
            reply_kwargs["message_thread_id"] = thread_id
        else:
            details += "\nЧтобы получить ID темы, отправьте /id внутри неё."
        bot.send_message(message.chat.id, details, **reply_kwargs)

    @bot.message_handler(content_types=["web_app_data"])
    def handle_web_app_order(message):
        if admin_chat_id is None:
            bot.send_message(
                message.chat.id,
                "Прием заказов временно не настроен. Попробуйте позже.",
            )
            LOGGER.error("Set TELEGRAM_ADMIN_CHAT_ID to enable order notifications.")
            return

        try:
            order = parse_order(json.loads(message.web_app_data.data))
        except (ValueError, TypeError) as error:
            bot.send_message(message.chat.id, f"Заказ не принят: {error}")
            return

        user = message.from_user
        username = f"@{user.username}" if user.username else user.first_name
        order_number = generate_order_number()
        customer = f"{username} (ID {user.id})"
        send_admin_message(
            bot,
            admin_chat_id,
            format_order_message(order, order_number, customer=customer),
            admin_thread_id,
        )
        bot.send_message(
            message.chat.id,
            f"Заказ принят! Номер заказа: {order_number}. Оператор свяжется с вами.",
        )

    local_server = start_local_site(bot, admin_chat_id, admin_thread_id)
    print("Бот запущен. Локальный сайт: http://127.0.0.1:8765", flush=True)
    try:
        bot.infinity_polling(skip_pending=False)
    except KeyboardInterrupt:
        print("\nБот остановлен.", flush=True)
    finally:
        local_server.shutdown()
        local_server.server_close()
        bot.stop_polling()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, stream=sys.stdout)
    main()
