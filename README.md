# FUEL BAR

## Frontend

The interface uses React, Vite, Tailwind CSS, and Radix primitives. It is primarily a Telegram Mini App: there the order button is Telegram's native main button, and in a browser it is a bar at the bottom of the page. The phone number is masked as `+38 (0XX) XXX XX XX`; delivery date and time are optional and chosen in bottom sheets (time in 5-minute steps).

The interface is available in Ukrainian and Russian. The language comes from the customer's saved choice, then their Telegram language, then the browser; Ukrainian is the default. Texts live in `src/i18n/uk.ts` and `src/i18n/ru.ts`, and TypeScript fails the build if a translation is missing. Messages in the orders group stay in Russian.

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
Every order gets a short unique reference such as `FB-QVPMS0`, made from the order time; it is included in the group notification and customer confirmation. In a private chat, `/start` also adds a persistent **Магазин** menu button that opens the web app.

## Run locally

The commands are for macOS and Linux, run from the project root. On Windows, use `.\.venv\Scripts\python.exe` instead of `.venv/bin/python`.

### First-time setup

```bash
npm install
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
```

Create `.env.local` in the project root. Git ignores it; never commit it or paste the token into chat.

```
TELEGRAM_BOT_TOKEN=<token from BotFather>
TELEGRAM_ADMIN_CHAT_ID=<orders group ID>
TELEGRAM_ADMIN_THREAD_ID=<topic ID, optional>
WEB_APP_URL=<public HTTPS address of the shop>
```

### Every day

Use two terminals.

1. The bot and order API on port 8765. It needs a built site in `www`, so build first:

   ```bash
   npm run build
   .venv/bin/python scripts/run_local_bot.py
   ```

2. The site with live reload on port 5173:

   ```bash
   npm run dev
   ```

Open `http://127.0.0.1:5173`; it sends orders to the local bot. **Orders are real:** they arrive in the configured Telegram group. `http://127.0.0.1:8765` serves the last build instead. Do not open the page through `file://`.

### When to restart

- Changed files in `src`: nothing to do, the page on port 5173 updates itself.
- Changed `.py` files or `.env.local`: stop the bot with Ctrl+C and start it again.
- Installed or updated npm packages: restart `npm run dev`.

If a port is still busy, find the process with `lsof -nP -iTCP:8765 -sTCP:LISTEN` and stop it with `kill <PID>`.

### Checks

```bash
npm test
.venv/bin/python -m unittest tests/test_order_api.py tests/test_webhook.py
```

### Telegram settings

Send `/id` inside the destination topic to get its group and topic IDs. Stop the bot with Ctrl+C, put `TELEGRAM_ADMIN_CHAT_ID=<group-id>` and `TELEGRAM_ADMIN_THREAD_ID=<topic-id>` in the ignored `.env.local` file, and start it again to enable order notifications in that topic. The runner reads these settings along with `TELEGRAM_BOT_TOKEN` and `WEB_APP_URL` from this file.

The local polling runner refuses to start while a webhook is configured. To intentionally switch from Vercel webhook delivery to local polling, pass `--switch-to-local`; this removes the active webhook. `WEB_APP_URL` must be a public HTTPS URL for Telegram to open the mini app inside Telegram.
