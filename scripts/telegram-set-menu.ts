import { scriptEnv } from "./env";

async function main() {
  const env = scriptEnv();
  const response = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/setChatMenuButton`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ menu_button: { type: "web_app", text: "Shop", web_app: { url: env.APP_URL } } }) });
  console.log(`Telegram menu button configuration: ${(await response.json() as { ok?: boolean }).ok ? "ok" : "failed"}`);
}

void main();
