import json
import os
import re
import threading
import unittest
from http.server import ThreadingHTTPServer
from unittest.mock import Mock, patch
from urllib.request import Request, urlopen

from api.order import (
    handler,
    is_allowed_origin,
    submit_order,
    telegram_send_error_message,
)
from telebot.apihelper import ApiTelegramException


class VercelOrderApiTests(unittest.TestCase):
    def test_includes_telegram_rejection_reason_for_diagnosis(self):
        error = ApiTelegramException(
            "sendMessage",
            None,
            {"error_code": 400, "description": "Bad Request: message thread not found"},
        )

        message = telegram_send_error_message(error)

        self.assertIn("message thread not found", message)

    def test_submits_validated_order_and_returns_its_number(self):
        bot = Mock()
        payload = {
            "fuel": "95 бензин",
            "liters": 200,
            "totalPrice": 1,
            "address": "Киев, Крещатик 1",
            "phone": "+380501234567",
            "deliveryDate": "2026-12-25",
            "deliveryTime": "18:30",
            "comment": "Позвонить заранее",
        }

        order_number = submit_order(bot, -100123, payload)

        self.assertRegex(order_number, r"^FB-[0-9A-HJKMNP-TV-Z]{6}$")
        bot.send_message.assert_called_once()
        chat_id, message = bot.send_message.call_args.args
        self.assertEqual(chat_id, -100123)
        self.assertIn(f"Номер заказа: {order_number}", message)
        self.assertIn("Сумма: 13000 ₴", message)
        self.assertIn("Дата доставки: 25.12.2026", message)
        self.assertIn("Время доставки: 18:30", message)

    def test_rejects_orders_from_another_origin(self):
        self.assertTrue(
            is_allowed_origin("https://fuel-bar.vercel.app", "https://fuel-bar.vercel.app")
        )
        self.assertFalse(
            is_allowed_origin("https://other.example", "https://fuel-bar.vercel.app")
        )
        self.assertFalse(
            is_allowed_origin("http://fuel-bar.vercel.app", "http://fuel-bar.vercel.app")
        )

    def test_post_endpoint_returns_order_number_after_group_send(self):
        bot = Mock()
        payload = {
            "fuel": "95 бензин",
            "liters": 20,
            "address": "Киев",
            "phone": "+380501234567",
        }
        server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        thread = threading.Thread(target=server.serve_forever)
        thread.start()
        try:
            with patch.dict(
                os.environ,
                {
                    "TELEGRAM_BOT_TOKEN": "test-token",
                    "TELEGRAM_ADMIN_CHAT_ID": "-100123",
                    "TELEGRAM_ADMIN_THREAD_ID": "456",
                    "WEB_APP_URL": "https://fuel-bar.vercel.app",
                },
            ), patch("api.order.telebot.TeleBot", return_value=bot):
                request = Request(
                    f"http://127.0.0.1:{server.server_port}/api/order",
                    data=json.dumps(payload).encode(),
                    headers={
                        "Content-Type": "application/json",
                        "Origin": "https://fuel-bar.vercel.app",
                    },
                    method="POST",
                )
                with urlopen(request, timeout=3) as response:
                    result = json.loads(response.read())

            self.assertTrue(result["ok"])
            self.assertRegex(result["orderNumber"], r"^FB-[0-9A-HJKMNP-TV-Z]{6}$")
            bot.send_message.assert_called_once()
            self.assertEqual(bot.send_message.call_args.kwargs["message_thread_id"], 456)
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=3)


if __name__ == "__main__":
    unittest.main()
