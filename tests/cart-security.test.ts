import { beforeEach, describe, expect, it } from "vitest";
import { createCsrfToken } from "@/lib/server/csrf";
import { hasValidCartMutation } from "@/lib/server/cart-security";

beforeEach(() => {
  process.env.SESSION_SECRET = "01234567890123456789012345678901";
  process.env.DATABASE_URL = "postgresql://test";
  process.env.TELEGRAM_BOT_TOKEN = "test-token";
  process.env.TELEGRAM_BOT_USERNAME = "test_bot";
  process.env.TELEGRAM_WEBHOOK_SECRET = "webhook-secret";
  process.env.APP_URL = "http://localhost:3000";
});

describe("cart request security", () => {
  it("accepts same-origin or a session-bound CSRF token", () => {
    expect(hasValidCartMutation(new Request("http://localhost:3000/api/cart/items/x", { headers: { origin: "http://localhost:3000" } }), BigInt(42))).toBe(true);
    expect(hasValidCartMutation(new Request("http://localhost:3000/api/cart/items/x", { headers: { "x-wira-csrf": createCsrfToken(BigInt(42)) } }), BigInt(42))).toBe(true);
  });

  it("rejects missing and cross-user CSRF tokens", () => {
    expect(hasValidCartMutation(new Request("http://localhost:3000/api/cart/items/x"), BigInt(42))).toBe(false);
    expect(hasValidCartMutation(new Request("http://localhost:3000/api/cart/items/x", { headers: { "x-wira-csrf": createCsrfToken(BigInt(43)) } }), BigInt(42))).toBe(false);
  });
});
