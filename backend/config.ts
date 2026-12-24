function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Environment variable ${name} is not set`);
  return value;
}

/** Backend settings: from the Vercel project in production, from .env.local on a computer. */
export const config = {
  get botToken() {
    return required("TELEGRAM_BOT_TOKEN");
  },
  /** Proves that a webhook request really comes from Telegram. */
  get webhookSecret() {
    return required("TELEGRAM_WEBHOOK_SECRET");
  },
  /** The group that receives orders. */
  get ordersChatId() {
    return required("TELEGRAM_ADMIN_CHAT_ID");
  },
  /** The topic inside that group; without it orders go to the general chat. */
  get ordersThreadId() {
    return Number(process.env.TELEGRAM_ADMIN_THREAD_ID) || undefined;
  },
  /** The shop address that the bot's buttons open. */
  get shopUrl() {
    return required("WEB_APP_URL");
  },
  /** Set by scripts/local-backend.mts. */
  get isLocal() {
    return Boolean(process.env.IS_LOCAL);
  },
};
