const API_URL = "https://api.telegram.org";
const TIMEOUT_MS = 10_000;

/** Telegram answered and refused the request. Network failures surface as other errors. */
export class TelegramError extends Error {
  constructor(
    readonly code: number,
    readonly description: string,
  ) {
    super(description);
    this.name = "TelegramError";
  }
}

interface SendMessageOptions {
  message_thread_id?: number;
  reply_markup?: object;
}

export class TelegramBot {
  constructor(private readonly token: string) {}

  async call<Result>(
    method: string,
    params: object = {},
    signal = AbortSignal.timeout(TIMEOUT_MS),
  ): Promise<Result> {
    const response = await fetch(`${API_URL}/bot${this.token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
      signal,
    });
    const reply = (await response.json()) as
      | { ok: true; result: Result }
      | { ok: false; error_code: number; description: string };
    if (!reply.ok) throw new TelegramError(reply.error_code, reply.description);
    return reply.result;
  }

  sendMessage(chatId: number, text: string, options: SendMessageOptions = {}) {
    return this.call("sendMessage", { chat_id: chatId, text, ...options });
  }
}
