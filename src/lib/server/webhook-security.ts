import "server-only";

export function hasValidTelegramWebhookSecret(request: Request, expectedSecret: string) {
  return request.headers.get("x-telegram-bot-api-secret-token") === expectedSecret;
}
