import { config } from "../config";

/** Telegram answered and refused the request. Network failures surface as other errors. */
export class TelegramError extends Error {}

export async function callTelegram<Result>(
  method: string,
  params: object = {},
  signal = AbortSignal.timeout(10_000),
): Promise<Result> {
  const url = `https://api.telegram.org/bot${config.botToken}/${method}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
    signal,
  });
  const reply = (await response.json()) as
    { ok: true; result: Result } | { ok: false; description: string };
  if (!reply.ok) throw new TelegramError(reply.description);
  return reply.result;
}

export function sendMessage(chatId: number | string, text: string, options: object = {}) {
  return callTelegram("sendMessage", { chat_id: chatId, text, ...options });
}
