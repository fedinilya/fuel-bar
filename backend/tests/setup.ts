import { afterEach, beforeEach, expect, vi } from "vitest";

const ENV = {
  TELEGRAM_BOT_TOKEN: "test-token",
  TELEGRAM_ADMIN_CHAT_ID: "-100123",
  TELEGRAM_ADMIN_THREAD_ID: "456",
  TELEGRAM_WEBHOOK_SECRET: "secret",
  WEB_APP_URL: "https://fuel.example",
};
export const ORDER = {
  fuel: "95 бензин",
  liters: 200,
  totalPrice: 1,
  address: "Киев, Крещатик 1",
  phone: "+380501234567",
  deliveryDate: "2026-12-25",
  deliveryTime: "18:30",
  comment: "Позвонить заранее",
};

/** Stands in for Telegram: receives the method and parameters, returns the reply. */
export const telegram = vi.fn<(method: string, params: any) => object>();
/** Parameters of every sendMessage call. */
export const sent = () =>
  telegram.mock.calls.filter(([method]) => method === "sendMessage").map(([, params]) => params);

beforeEach(() => {
  telegram.mockReset().mockReturnValue({ ok: true, result: true });
  for (const [name, value] of Object.entries(ENV)) vi.stubEnv(name, value);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    expect(url).toMatch(/^https:\/\/api\.telegram\.org\/bottest-token\//);
    return Response.json(telegram(url.split("/").pop()!, JSON.parse(init.body as string)));
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
