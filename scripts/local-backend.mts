import { existsSync, readFileSync } from "node:fs";
import { text } from "node:stream/consumers";
import { parseEnv } from "node:util";
import type { Plugin } from "vite";
import { runLocalBot } from "./local-bot.mts";

const ENV_FILE = ".env.local";

type OrderApi = typeof import("../api/order");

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
      runLocalBot(server, controller.signal).catch((error) =>
        console.error("[bot] Not started. Check .env.local.", error),
      );
    },
  };
}
