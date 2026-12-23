import type { IncomingMessage } from "node:http";
import { setTimeout as sleep } from "node:timers/promises";
import { loadEnv, type Plugin, type ViteDevServer } from "vite";
import type { TelegramUpdate } from "../backend/bot";
import type { Env } from "../backend/config";

const POLL_SECONDS = 25;
const RETRY_MS = 3_000;
const MAX_CONFLICTS = 5;

// Vite reloads this module when it restarts, so the running poller is kept outside of it.
const globals = globalThis as typeof globalThis & { stopFuelBarBot?: () => void };

/** Loads backend code through Vite, so edits apply to the next request without a restart. */
function backendLoader(server: ViteDevServer) {
  const load = <Module,>(file: string) =>
    server.ssrLoadModule(`/backend/${file}.ts`) as Promise<Module>;
  return {
    bot: () => load<typeof import("../backend/bot")>("bot"),
    config: () => load<typeof import("../backend/config")>("config"),
    orderEndpoint: () => load<typeof import("../backend/order-endpoint")>("order-endpoint"),
    telegram: () => load<typeof import("../backend/telegram")>("telegram"),
  };
}

type Backend = ReturnType<typeof backendLoader>;

async function toRequest(message: IncomingMessage) {
  const chunks: Buffer[] = [];
  for await (const chunk of message) chunks.push(chunk);
  return new Request("http://localhost/api/order", {
    method: "POST",
    headers: { "Content-Type": message.headers["content-type"] ?? "" },
    body: Buffer.concat(chunks),
  });
}

/** Receives bot messages by polling, because Telegram cannot call a webhook on localhost. */
async function pollTelegram(backend: Backend, env: Env, signal: AbortSignal) {
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  const webAppUrl = env.WEB_APP_URL?.trim();
  if (!token || !webAppUrl) {
    console.warn("[bot] Not started: set TELEGRAM_BOT_TOKEN and WEB_APP_URL in .env.local.");
    return;
  }

  const { TelegramBot, TelegramError } = await backend.telegram();
  const { readOrdersChat } = await backend.config();
  const bot = new TelegramBot(token);
  const context = { bot, webAppUrl, ordersChat: readOrdersChat(env), isLocal: true };
  let isAnnounced = false;
  let conflicts = 0;
  let offset: number | undefined;

  while (!signal.aborted) {
    try {
      if (!isAnnounced) {
        const webhook = await bot.call<{ url: string }>("getWebhookInfo");
        if (webhook.url) {
          console.warn(
            "[bot] Not started: the bot is connected to a webhook, so Vercel answers its messages.\n" +
              "      Orders from this site still work. To answer locally: npm run webhook:delete",
          );
          return;
        }
        console.info("[bot] Answering Telegram messages from this computer.");
        isAnnounced = true;
      }

      const updates = await bot.call<TelegramUpdate[]>(
        "getUpdates",
        { offset, timeout: POLL_SECONDS, allowed_updates: ["message"] },
        AbortSignal.any([signal, AbortSignal.timeout((POLL_SECONDS + 10) * 1000)]),
      );
      conflicts = 0;
      for (const update of updates) {
        offset = update.update_id + 1;
        try {
          const { handleUpdate } = await backend.bot();
          await handleUpdate(update, context);
        } catch (error) {
          console.error("[bot] Message failed:", error);
        }
      }
    } catch (error) {
      if (signal.aborted) return;
      if (error instanceof TelegramError && error.code === 401) {
        console.error("[bot] Stopped: Telegram rejected TELEGRAM_BOT_TOKEN.");
        return;
      }
      if (error instanceof TelegramError && error.code === 409 && ++conflicts >= MAX_CONFLICTS) {
        console.error("[bot] Stopped: another copy of the bot is running. Stop it and restart.");
        return;
      }
      if (!(error instanceof TelegramError && error.code === 409)) {
        console.error("[bot] Telegram is unavailable, retrying:", error);
      }
      await sleep(RETRY_MS, undefined, { signal }).catch(() => undefined);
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

    config(_config, { mode }) {
      const { WEB_APP_URL = "" } = loadEnv(mode, process.cwd(), "");
      // Lets Telegram open the dev server through the tunnel set in WEB_APP_URL.
      return URL.canParse(WEB_APP_URL)
        ? { server: { allowedHosts: [new URL(WEB_APP_URL).hostname] } }
        : undefined;
    },

    configureServer(server) {
      const env = loadEnv(server.config.mode, server.config.root, "");
      const backend = backendLoader(server);

      server.middlewares.use("/api/order", async (request, response, next) => {
        try {
          const { handleOrderRequest } = await backend.orderEndpoint();
          const result =
            request.method === "POST"
              ? await handleOrderRequest(await toRequest(request), env, { isLocal: true })
              : Response.json({ error: "Use POST to submit an order." }, { status: 405 });
          response.writeHead(result.status, { "Content-Type": "application/json; charset=utf-8" });
          response.end(await result.text());
        } catch (error) {
          next(error);
        }
      });

      globals.stopFuelBarBot?.();
      const controller = new AbortController();
      globals.stopFuelBarBot = () => controller.abort();
      server.httpServer?.once("close", () => controller.abort());
      pollTelegram(backend, env, controller.signal).catch((error) =>
        console.error("[bot] Stopped:", error),
      );
    },
  };
}
