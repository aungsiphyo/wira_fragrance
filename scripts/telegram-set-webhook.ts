import { scriptEnv } from "./env";

async function main() {
  const env = scriptEnv();
  const response = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/setWebhook`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: `${env.APP_URL}/api/telegram/webhook`, secret_token: env.TELEGRAM_WEBHOOK_SECRET, allowed_updates: ["message", "callback_query"] }) });
  console.log(`Telegram webhook registration: ${(await response.json() as { ok?: boolean }).ok ? "ok" : "failed"}`);
}

void main();
