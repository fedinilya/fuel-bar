export type Env = Record<string, string | undefined>;

/** The text is shown to the customer, so it must not contain secrets. */
export class ConfigError extends Error {}

export interface OrdersChat {
  id: number;
  threadId?: number;
}

/** Reads the group that receives orders; undefined until its ID is configured. */
export function readOrdersChat(env: Env): OrdersChat | undefined {
  const chatId = env.TELEGRAM_ADMIN_CHAT_ID?.trim();
  const threadId = env.TELEGRAM_ADMIN_THREAD_ID?.trim();
  if (!chatId) return undefined;

  if (!/^-?\d+$/.test(chatId)) {
    console.error("TELEGRAM_ADMIN_CHAT_ID must be numeric.");
    throw new ConfigError("Некорректно настроен чат для заказов.");
  }
  if (threadId && !/^[1-9]\d*$/.test(threadId)) {
    console.error("TELEGRAM_ADMIN_THREAD_ID must be a positive topic ID.");
    throw new ConfigError("Некорректно настроен ID темы заказов.");
  }
  return { id: Number(chatId), threadId: threadId ? Number(threadId) : undefined };
}

/** Returns the trimmed variables, or throws naming the missing ones in the server log only. */
export function requireEnv<Name extends string>(env: Env, names: readonly Name[]) {
  const missing = names.filter((name) => !env[name]?.trim());
  if (missing.length > 0) {
    console.error(`Missing environment variables: ${missing.join(", ")}`);
    throw new ConfigError("Прием заказов не настроен. Проверьте переменные Vercel.");
  }
  return Object.fromEntries(names.map((name) => [name, env[name]!.trim()])) as Record<Name, string>;
}
