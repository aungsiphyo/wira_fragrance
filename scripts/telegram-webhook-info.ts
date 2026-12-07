import { scriptEnv } from "./env";

async function main() {
  const response = await fetch(`https://api.telegram.org/bot${scriptEnv().TELEGRAM_BOT_TOKEN}/getWebhookInfo`);
  const result = await response.json() as { ok?: boolean; result?: { url?: string; pending_update_count?: number; last_error_message?: string } };
  if (!result.ok || !result.result) throw new Error("Unable to inspect Telegram webhook");
  console.log(JSON.stringify({ url: result.result.url, pendingUpdateCount: result.result.pending_update_count, hasLastError: Boolean(result.result.last_error_message) }, null, 2));
}

void main();
