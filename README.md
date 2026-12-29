# FUEL BAR

## Frontend

The interface uses React, Vite, Tailwind CSS, and Base UI primitives. It is primarily a Telegram Mini App: there the order button is Telegram's native main button, and in a browser it is a bar at the bottom of the page. The order takes two steps, volume and then delivery, so that each fits a phone screen without scrolling. The phone number is masked as `+38 (0XX) XXX XX XX`; delivery date and time are optional and chosen in bottom sheets. Time is chosen in 5-minute steps; delivery hours are set by `DELIVERY_HOURS` in `src/lib/date-time.ts`.

The interface is available in Ukrainian and Russian. The language comes from the customer's saved choice, then their Telegram language, then the browser; Ukrainian is the default. Texts live in `src/i18n/uk.ts` and `src/i18n/ru.ts`, the bot's replies to customers in `backend/services/bot-texts.ts`, and TypeScript fails the build if a translation is missing. Messages in the orders group stay in Russian.

Run the development server with:

```bash
npm run dev
```

For a production build used by Vercel:

```bash
npm run build
```

## Telegram bot on Vercel

Vercel builds the Vite frontend into `www` using `vercel.json` and turns the files in `api` into functions. The backend itself is in `backend`; prices, volume limits and the fuel name are shared with the site through `src/lib/pricing.ts`. `api/tsconfig.json` is required: without it Vercel emits functions that fail to start.

Browser and Telegram Mini App orders are posted to `/api/order`; successful orders notify the configured Telegram group and return an order number to the app. `/api/webhook` answers Telegram bot commands. `WEB_APP_URL` must be the deployed HTTPS site URL: the bot's buttons open it. Orders are accepted only from pages on the same domain as the API.

Add these environment variables in Vercel:

- `TELEGRAM_BOT_TOKEN` — token from BotFather.
- `TELEGRAM_WEBHOOK_SECRET` — a private secret token for Telegram webhook verification.
- `WEB_APP_URL` — the deployed site URL, including `https://`.
- `TELEGRAM_ADMIN_CHAT_ID` — the numeric ID of the group that receives orders; it can be added after deployment.
- `TELEGRAM_ADMIN_THREAD_ID` — optional topic ID for a forum group; get it by sending `/id` inside the desired topic.

To launch the app from the bot profile like Telegram's `@DurgerKingBot` Mini App, configure the main app once in `@BotFather`: `/mybots` → select your bot → **Bot Settings** → **Configure Mini App** → **Enable Mini App**, and set `https://fuel-bar.vercel.app` as its URL. This profile-level launch button is separate from the webhook. In a private chat, the bot also answers any message with a button that opens the shop and adds a **Магазин** chat menu button.

Deploy the project, then connect the bot to it once from a trusted computer. Add `TELEGRAM_WEBHOOK_SECRET` (the same value as in Vercel) and `TELEGRAM_WEBHOOK_URL=https://<your-vercel-domain>/api/webhook` to `.env.local`, then run:

```bash
npm run webhook:set
```

Add the bot to the orders group, then send `/id` inside the topic where orders should appear. Set the returned group ID as `TELEGRAM_ADMIN_CHAT_ID` and the topic ID as `TELEGRAM_ADMIN_THREAD_ID` in Vercel, then redeploy. If you leave the topic ID empty, orders go to the group's general chat. In a private chat, any message gets the button for opening the mini app; `/id` works only in groups. The bot needs permission to post in the group.

The price is 70 ₴/L for orders under 100 L and 65 ₴/L for orders of 100 L or more. Totals are recalculated by the backend; client-supplied totals are not trusted. The bot validates the fuel and volume before forwarding an order.
Every order gets a short unique reference such as `#QVPMS0`, made from the order time; it is included in the group notification and customer confirmation. In a private chat, `/start` also adds a persistent **Магазин** menu button that opens the web app.

## Run locally

You need Node.js 22 or newer.

1. Install the packages: `npm install`.
2. Create `.env.local` in the project root. Git ignores it; never commit it or paste the token into chat.

   ```
   TELEGRAM_BOT_TOKEN=<token from BotFather>
   TELEGRAM_ADMIN_CHAT_ID=<orders group ID>
   TELEGRAM_ADMIN_THREAD_ID=<topic ID, optional>
   WEB_APP_URL=<public HTTPS address of the shop or of your tunnel>
   ```

3. Start the site, the order API and the bot together:

   ```bash
   npm run dev
   ```

Open `http://127.0.0.1:5173`. **Orders are real:** they arrive in the configured Telegram group, marked as test orders. Changes in `src`, `api`, `backend` and `.env.local` apply by themselves; restart only after installing packages.

To open the local shop inside Telegram, point an HTTPS tunnel at port 5173 (`ngrok http 5173`) and put its address in `WEB_APP_URL`.

### Who answers in Telegram

A bot has one place that receives its messages: either Vercel or one computer.

- While a webhook is set, Vercel answers and `npm run dev` leaves the bot alone. Orders from the local site still work.
- `npm run webhook:delete` disconnects Vercel, so the bot answers from your computer after a restart of `npm run dev`. **Customers get no replies from the bot when your computer is off.**
- `npm run webhook:set` connects Vercel again.

To find the group and topic IDs, send `/id` inside the topic where orders should appear.

### Checks

```bash
npm run format
npm test
npm run build
```
