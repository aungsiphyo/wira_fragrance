import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { createSessionToken, verifySessionToken } from "@/lib/server/session";
import { validateTelegramInitData } from "@/lib/server/telegram-auth";
import { hasValidTelegramWebhookSecret } from "@/lib/server/webhook-security";
import { isAdminTelegramId } from "@/lib/server/admin";

const botToken = "123456:unit-test-token";
const sessionSecret = "01234567890123456789012345678901";

beforeEach(() => {
  process.env.TELEGRAM_BOT_TOKEN = botToken;
  process.env.TELEGRAM_AUTH_MAX_AGE_SECONDS = "86400";
  process.env.SESSION_SECRET = sessionSecret;
  process.env.ADMIN_TELEGRAM_IDS = "42,9001";
  process.env.DATABASE_URL = "postgresql://test";
  process.env.APP_URL = "http://localhost:3000";
  process.env.TELEGRAM_BOT_USERNAME = "test_bot";
  process.env.TELEGRAM_WEBHOOK_SECRET = "webhook-secret";
  process.env.ADMIN_CHAT_ID = "42";
});

function initData(user = { id: 42, first_name: "Test", username: "tester" }, authDate = 1_700_000_000) {
  const params = new URLSearchParams({ auth_date: String(authDate), query_id: "AAE", user: JSON.stringify(user) });
  const dataCheckString = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `${key}=${value}`).join("\n");
  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  params.set("hash", createHmac("sha256", secret).update(dataCheckString).digest("hex"));
  return params.toString();
}

describe("Telegram security", () => {
  it("accepts a valid signature and rejects tampering and expiry", () => {
    expect(validateTelegramInitData(initData(), 1_700_000_100).user.id).toBe(42);
    expect(() => validateTelegramInitData(initData().replace("tester", "other"), 1_700_000_100)).toThrow();
    expect(() => validateTelegramInitData(initData(), 1_700_100_000)).toThrow();
  });

  it("rejects malformed data and verifies signed sessions with expiry", () => {
    expect(() => validateTelegramInitData("user=bad", 1_700_000_100)).toThrow();
    const token = createSessionToken(BigInt(42), 100);
    expect(verifySessionToken(token, 101)?.telegramUserId).toBe(BigInt(42));
    expect(verifySessionToken(token, 100 + 60 * 60 * 24 * 7)).toBeNull();
    expect(verifySessionToken(`${token}x`, 101)).toBeNull();
  });

  it("fails closed for non-admin identities and checks webhook secrets", () => {
    expect(isAdminTelegramId(42)).toBe(true);
    expect(isAdminTelegramId(43)).toBe(false);
    expect(hasValidTelegramWebhookSecret(new Request("http://localhost", { headers: { "x-telegram-bot-api-secret-token": "webhook-secret" } }), "webhook-secret")).toBe(true);
    expect(hasValidTelegramWebhookSecret(new Request("http://localhost"), "webhook-secret")).toBe(false);
  });
});
