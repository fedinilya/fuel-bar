import os

import telebot


def main():
    token = os.environ.get("TELEGRAM_BOT_TOKEN")
    secret = os.environ.get("TELEGRAM_WEBHOOK_SECRET")
    webhook_url = os.environ.get("TELEGRAM_WEBHOOK_URL")
    if not webhook_url:
        deployment_url = os.environ.get("VERCEL_URL", "")
        if deployment_url:
            webhook_url = f"https://{deployment_url}/api/webhook"

    missing = [
        name for name, value in (
            ("TELEGRAM_BOT_TOKEN", token),
            ("TELEGRAM_WEBHOOK_SECRET", secret),
            ("TELEGRAM_WEBHOOK_URL or VERCEL_URL", webhook_url),
        )
        if not value
    ]
    if missing:
        raise SystemExit(f"Missing environment variables: {', '.join(missing)}")
    if not webhook_url.startswith("https://"):
        raise SystemExit("TELEGRAM_WEBHOOK_URL must use HTTPS.")

    bot = telebot.TeleBot(token)
    if not bot.set_webhook(
        url=webhook_url,
        secret_token=secret,
        allowed_updates=["message"],
    ):
        raise SystemExit("Telegram rejected the webhook configuration.")
    print(f"Telegram webhook configured: {webhook_url}")


if __name__ == "__main__":
    main()
