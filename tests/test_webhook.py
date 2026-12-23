import json
import re
import unittest
from unittest.mock import Mock

from api.webhook import _handle_update, generate_order_number, parse_order
from scripts.run_local_bot import notify_local_order


class ParseOrderTests(unittest.TestCase):
    def test_generates_human_readable_order_number(self):
        self.assertRegex(generate_order_number(), r"^FB-[0-9A-HJKMNP-TV-Z]{6}$")
        self.assertEqual(generate_order_number(1_800_000_000), generate_order_number(1_800_000_000))
        numbers = {generate_order_number(1_800_000_000 + second) for second in range(10_000)}
        self.assertEqual(len(numbers), 10_000)

    def test_recalculates_price_and_keeps_delivery_preference(self):
        order = parse_order({
            "fuel": "95 бензин",
            "liters": 200,
            "totalPrice": 1,
            "address": "Киев, Крещатик 1",
            "phone": "+380501234567",
            "deliveryDate": "2026-12-25",
            "deliveryTime": "18:30",
            "comment": "Позвонить заранее",
        })

        self.assertEqual(order["total"], 13_000)
        self.assertEqual(order["delivery_date"], "2026-12-25")
        self.assertEqual(order["delivery_time"], "18:30")

    def test_100_liters_uses_standard_rate(self):
        order = parse_order({
            "fuel": "95 бензин",
            "liters": 100,
            "totalPrice": 1,
            "address": "Киев",
            "phone": "+380501234567",
        })

        self.assertEqual(order["total"], 7_000)

    def test_rejects_invalid_fuel_and_volume(self):
        payload = {
            "fuel": "95 бензин",
            "liters": 15,
            "address": "Киев",
            "phone": "+380501234567",
        }

        with self.assertRaises(ValueError):
            parse_order(payload)

        payload["liters"] = 20
        payload["fuel"] = "ДТ"
        with self.assertRaises(ValueError):
            parse_order(payload)

    def test_group_start_does_not_offer_private_web_app_button(self):
        bot = Mock()
        update = {
            "message": {
                "chat": {"id": -100123, "type": "supergroup"},
                "text": "/start",
            },
        }

        _handle_update(bot, update, None, "https://fuel.example")

        args, kwargs = bot.send_message.call_args
        self.assertEqual(args[0], -100123)
        self.assertIn("личный чат", args[1])
        self.assertNotIn("reply_markup", kwargs)
        bot.set_chat_menu_button.assert_not_called()

    def test_private_start_sets_store_menu_button_and_start_button(self):
        bot = Mock()
        update = {
            "message": {
                "chat": {"id": 123, "type": "private"},
                "text": "/start",
            },
        }
        web_app_url = "https://fuel.example"

        _handle_update(bot, update, -100123, web_app_url)

        bot.send_message.assert_called_once()
        reply_markup = bot.send_message.call_args.kwargs["reply_markup"]
        self.assertEqual(reply_markup.keyboard[0][0].text, "Открыть магазин")
        bot.set_chat_menu_button.assert_called_once()
        menu_button = bot.set_chat_menu_button.call_args.kwargs["menu_button"]
        self.assertEqual(menu_button.text, "Магазин")
        self.assertEqual(menu_button.web_app.url, web_app_url)

    def test_id_in_topic_returns_group_and_topic_ids_in_same_topic(self):
        bot = Mock()
        update = {
            "message": {
                "chat": {"id": -100123, "type": "supergroup"},
                "message_thread_id": 456,
                "text": "/id",
            },
        }

        _handle_update(bot, update, -100123, "https://fuel.example")

        args, kwargs = bot.send_message.call_args
        self.assertEqual(args[0], -100123)
        self.assertIn("Chat ID группы: -100123", args[1])
        self.assertIn("ID темы: 456", args[1])
        self.assertEqual(kwargs["message_thread_id"], 456)

    def test_web_app_order_number_is_in_group_and_customer_messages(self):
        bot = Mock()
        order_payload = {
            "fuel": "95 бензин",
            "liters": 20,
            "address": "Киев",
            "phone": "+380501234567",
        }
        update = {
            "message": {
                "chat": {"id": 123, "type": "private"},
                "from": {"first_name": "Клиент"},
                "web_app_data": {"data": json.dumps(order_payload)},
            },
        }

        _handle_update(
            bot,
            update,
            -100123,
            "https://fuel.example",
            admin_thread_id=456,
        )

        group_text = bot.send_message.call_args_list[0].args[1]
        customer_text = bot.send_message.call_args_list[1].args[1]
        self.assertEqual(bot.send_message.call_args_list[0].kwargs["message_thread_id"], 456)
        order_number = re.search(r"FB-[0-9A-HJKMNP-TV-Z]{6}", group_text).group(0)
        self.assertIn(f"Номер заказа: {order_number}", group_text)
        self.assertIn(order_number, customer_text)

    def test_local_order_is_sent_to_the_configured_group(self):
        order = parse_order({
            "fuel": "95 бензин",
            "liters": 30,
            "address": "Киев",
            "phone": "+380501234567",
            "deliveryDate": "",
            "deliveryTime": "",
            "comment": "",
        })
        bot = Mock()

        order_number = notify_local_order(bot, -100123, order, admin_thread_id=456)

        args, kwargs = bot.send_message.call_args
        self.assertEqual(args[0], -100123)
        self.assertEqual(kwargs["message_thread_id"], 456)
        self.assertIn("Сумма: 2100 ₴", args[1])
        self.assertIn(f"Номер заказа: {order_number}", args[1])


if __name__ == "__main__":
    unittest.main()
