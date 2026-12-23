import { handleWebhookRequest } from "../backend/webhook-endpoint";

export function GET() {
  return Response.json({ ok: true, service: "FUEL BAR Telegram webhook" });
}

export function POST(request: Request) {
  return handleWebhookRequest(request);
}
