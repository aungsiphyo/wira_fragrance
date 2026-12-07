import { scriptEnv } from "./env";

async function main() {
  const response = await fetch(`https://api.telegram.org/bot${scriptEnv().TELEGRAM_BOT_TOKEN}/deleteWebhook`, { method: "POST" });
  console.log(`Telegram webhook removal: ${(await response.json() as { ok?: boolean }).ok ? "ok" : "failed"}`);
}

void main();
