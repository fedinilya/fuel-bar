# FUEL BAR

## Frontend

The interface uses React, Vite, Tailwind CSS, and shadcn-style UI components. The phone number is masked as `+38 (0XX) XXX-XX-XX`; delivery date and time are selected with calendar and time pickers. The selected date is shown as `ДД.ММ` while its year is kept for the order.

Run the development server with:

```powershell
npm run dev
```

For a production build used by Vercel:

```powershell
npm run build
```

## Telegram bot on Vercel

Vercel builds the Vite frontend into `www` using `vercel.json`. Browser and Telegram Mini App orders are posted to `api/order.py`; successful orders notify the configured Telegram group and return an order number to the app. `api/webhook.py` handles Telegram bot commands and legacy Mini App data messages. `WEB_APP_URL` must be the deployed HTTPS site URL, and the website's origin must match it.

Add these environment variables in Vercel:

- `TELEGRAM_BOT_TOKEN` — token from BotFather.
- `TELEGRAM_WEBHOOK_SECRET` — a private secret token for Telegram webhook verification.
- `WEB_APP_URL` — the deployed site URL, including `https://`.
- `TELEGRAM_ADMIN_CHAT_ID` — the numeric ID of the group that receives orders; it can be added after deployment.
- `TELEGRAM_ADMIN_THREAD_ID` — optional topic ID for a forum group; get it by sending `/id` inside the desired topic.

To launch the app from the bot profile like Telegram's `@DurgerKingBot` Mini App, configure the main app once in `@BotFather`: `/mybots` → select your bot → **Bot Settings** → **Configure Mini App** → **Enable Mini App**, and set `https://fuel-bar.vercel.app` as its URL. This profile-level launch button is separate from the webhook. In a private chat, `/start` also shows **Открыть магазин** and adds the **Магазин** chat menu button.

Deploy the project, then configure Telegram's webhook from a trusted local terminal. Set `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, and `TELEGRAM_WEBHOOK_URL` in that terminal, where the webhook URL is `https://<your-vercel-domain>/api/webhook`, then run:

```powershell
.\.venv\Scripts\python.exe scripts\set_webhook.py
```

Add the bot to the orders group, then send `/id` inside the topic where orders should appear. Set the returned group ID as `TELEGRAM_ADMIN_CHAT_ID` and the topic ID as `TELEGRAM_ADMIN_THREAD_ID` in Vercel, then redeploy. If you leave the topic ID empty, orders go to the group's general chat. In a private chat, `/start` shows the button for opening the mini app. The bot needs permission to post in the group.

The price is 70 ₴/L for orders up to 100 L and 65 ₴/L for orders over 100 L. Totals are recalculated by the webhook; client-supplied totals are not trusted. The bot validates the fuel and volume before forwarding an order.
Every order gets a short unique reference such as `FB-7A31C9D20B4E`; it is included in the group notification and customer confirmation. In a private chat, `/start` also adds a persistent **Магазин** menu button that opens the web app.

## Run locally

Build the frontend first, then start the bot poller and loopback-only website/order endpoint:

```powershell
npm run build
.\.venv\Scripts\python.exe scripts\run_local_bot.py
```

Open `http://127.0.0.1:8765` in the browser to submit a local order. For frontend development, `npm run dev` starts Vite on port 5173 and proxies `/api/order` to the local bot. Do not use the `file://` page for sending orders. The runner reads the token from the ignored `.env.local` file or from `TELEGRAM_BOT_TOKEN` in the environment. Do not paste the token into chat or commit `.env.local`.

Send `/id` inside the destination topic to get its group and topic IDs. Stop the bot with Ctrl+C, put `TELEGRAM_ADMIN_CHAT_ID=<group-id>` and `TELEGRAM_ADMIN_THREAD_ID=<topic-id>` in the ignored `.env.local` file, and start it again to enable order notifications in that topic. The runner reads these settings along with `TELEGRAM_BOT_TOKEN` and `WEB_APP_URL` from this file.

The local polling runner refuses to start while a webhook is configured. To intentionally switch from Vercel webhook delivery to local polling, pass `--switch-to-local`; this removes the active webhook. `WEB_APP_URL` must be a public HTTPS URL for Telegram to open the mini app inside Telegram.
