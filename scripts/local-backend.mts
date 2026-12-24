import { existsSync, readFileSync } from "node:fs";
import { text } from "node:stream/consumers";
import { setTimeout as sleep } from "node:timers/promises";
import { parseEnv } from "node:util";
import type { Plugin, ViteDevServer } from "vite";
import type { TelegramUpdate } from "../backend/bot";

const ENV_FILE = ".env.local";
const POLL_SECONDS = 25;

type OrderApi = typeof import("../api/order");
type Bot = typeof import("../backend/bot");
type Telegram = typeof import("../backend/telegram");

/** Receives bot messages by polling, because Telegram cannot call a webhook on localhost. */
async function runBot(server: ViteDevServer, signal: AbortSignal) {
  const { callTelegram } = (await server.ssrLoadModule("/backend/telegram.ts")) as Telegram;
  const webhook = await callTelegram<{ url: string }>("getWebhookInfo");
  if (webhook.url) {
    console.warn("[bot] Vercel answers the bot. To answer from here: npm run webhook:delete");
    return;
  }

  console.info("[bot] Answering Telegram messages from this computer.");
  let offset: number | undefined;
  while (!signal.aborted) {
    try {
      const updates = await callTelegram<TelegramUpdate[]>(
        "getUpdates",
        { offset, timeout: POLL_SECONDS, allowed_updates: ["message"] },
        AbortSignal.any([signal, AbortSignal.timeout((POLL_SECONDS + 10) * 1000)]),
      );
      for (const update of updates) {
        offset = update.update_id + 1;
        // Loaded for every message, so edits apply without a restart.
        const { handleUpdate } = (await server.ssrLoadModule("/backend/bot.ts")) as Bot;
        await handleUpdate(update);
      }
    } catch (error) {
      if (signal.aborted) return;
      console.error("[bot]", error);
      await sleep(3000);
    }
  }
}

/** Runs the order API and the Telegram bot inside `npm run dev`. */
export function localBackend(): Plugin {
  return {
    name: "fuel-bar-local-backend",
    // Vitest also starts a Vite server; tests must never talk to the real bot.
    apply: (_config, { command, isPreview }) =>
      command === "serve" && !isPreview && !process.env.VITEST,

    config() {
      if (existsSync(ENV_FILE))
        Object.assign(process.env, parseEnv(readFileSync(ENV_FILE, "utf8")));
      process.env.IS_LOCAL = "1";
      // Lets Telegram open the dev server through the tunnel set in WEB_APP_URL.
      const shopUrl = process.env.WEB_APP_URL;
      return shopUrl ? { server: { allowedHosts: [new URL(shopUrl).hostname] } } : undefined;
    },

    configureServer(server) {
      server.middlewares.use("/api/order", async (request, response, next) => {
        try {
          const { POST } = (await server.ssrLoadModule("/api/order.ts")) as OrderApi;
          const { origin = "", host = "" } = request.headers;
          const body = await text(request);
          const result = await POST(
            new Request("http://localhost/api/order", {
              method: "POST",
              headers: { Origin: origin, Host: host },
              body,
            }),
          );
          response.writeHead(result.status, { "Content-Type": "application/json" });
          response.end(await result.text());
        } catch (error) {
          next(error);
        }
      });

      const controller = new AbortController();
      server.httpServer?.once("close", () => controller.abort());
      runBot(server, controller.signal).catch((error) =>
        console.error("[bot] Not started. Check .env.local.", error),
      );
    },
  };
}
