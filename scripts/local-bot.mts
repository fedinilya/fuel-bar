import { setTimeout as sleep } from "node:timers/promises";
import type { ViteDevServer } from "vite";
import type { TelegramUpdate } from "../backend/services/bot-service";

const POLL_SECONDS = 25;

type BotService = typeof import("../backend/services/bot-service");
type TelegramService = typeof import("../backend/services/telegram-service");

/** Receives bot messages by polling, because Telegram cannot call a webhook on localhost. */
export async function runLocalBot(server: ViteDevServer, signal: AbortSignal) {
  const { callTelegram } = (await server.ssrLoadModule(
    "/backend/services/telegram-service.ts",
  )) as TelegramService;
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
        const { handleUpdate } = (await server.ssrLoadModule(
          "/backend/services/bot-service.ts",
        )) as BotService;
        await handleUpdate(update);
      }
    } catch (error) {
      if (signal.aborted) return;
      console.error("[bot]", error);
      await sleep(3000);
    }
  }
}
