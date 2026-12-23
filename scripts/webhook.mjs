// Connects the bot to Vercel (set) or frees it for local use (delete).
// Usage: node --env-file-if-exists=.env.local scripts/webhook.mjs set|delete
const action = process.argv[2];
const token = process.env.TELEGRAM_BOT_TOKEN;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
const url = process.env.TELEGRAM_WEBHOOK_URL;

function stop(message) {
  console.error(message);
  process.exit(1);
}

if (action !== "set" && action !== "delete") stop("Usage: webhook.mjs set|delete");
if (!token) stop("Set TELEGRAM_BOT_TOKEN.");
if (action === "set") {
  if (!secret || !url) stop("Set TELEGRAM_WEBHOOK_SECRET and TELEGRAM_WEBHOOK_URL.");
  if (!url.startsWith("https://")) stop("TELEGRAM_WEBHOOK_URL must use HTTPS.");
}

const [method, params] =
  action === "set"
    ? ["setWebhook", { url, secret_token: secret, allowed_updates: ["message"] }]
    : ["deleteWebhook", {}];
const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(params),
});
const reply = await response.json();
if (!reply.ok) stop(`Telegram refused: ${reply.description}`);
console.log(action === "set" ? `Webhook set: ${url}` : "Webhook deleted. Run npm run dev.");
