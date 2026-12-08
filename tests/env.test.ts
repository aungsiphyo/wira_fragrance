import { describe, expect, it } from "vitest";
import { getAdminNotificationChatIdsFromValues, parseServerEnv } from "@/lib/server/env";
import { isAdminTelegramId } from "@/lib/server/admin";

const required = {
  DATABASE_URL: "postgresql://test",
  TELEGRAM_BOT_TOKEN: "test-token",
  TELEGRAM_BOT_USERNAME: "test_bot",
  TELEGRAM_WEBHOOK_SECRET: "webhook-secret",
  SESSION_SECRET: "01234567890123456789012345678901",
  APP_URL: "http://localhost:3000",
};

describe("server environment", () => {
  it("accepts missing or empty admin configuration for customer flows", () => {
    expect(parseServerEnv(required).success).toBe(true);
    expect(parseServerEnv({ ...required, ADMIN_TELEGRAM_IDS: "", ADMIN_CHAT_ID: "" }).success).toBe(true);
  });

  it("rejects invalid nonempty admin configuration", () => {
    expect(parseServerEnv({ ...required, ADMIN_TELEGRAM_IDS: "not-an-id" }).success).toBe(false);
    expect(parseServerEnv({ ...required, ADMIN_CHAT_ID: "not-a-chat" }).success).toBe(false);
  });

  it("accepts explicit staging configuration and validates the scheduler secret length", () => {
    expect(parseServerEnv({ ...required, DEPLOYMENT_ENV: "staging", SCHEDULER_SECRET: "01234567890123456789012345678901" }).success).toBe(true);
    expect(parseServerEnv({ ...required, SCHEDULER_SECRET: "short" }).success).toBe(false);
    expect(parseServerEnv({ ...required, DEPLOYMENT_ENV: "production" }).success).toBe(true);
  });

  it("fails closed when the admin allowlist is empty", () => {
    process.env.ADMIN_TELEGRAM_IDS = "";
    process.env.ADMIN_CHAT_ID = "";
    expect(isAdminTelegramId(42)).toBe(false);
  });

  it("fans out admin notifications to the primary chat and allowlisted admins", () => {
    expect(getAdminNotificationChatIdsFromValues("1859688690", "1859688690,8218613927")).toEqual(["1859688690", "8218613927"]);
    expect(getAdminNotificationChatIdsFromValues("1859688690", "1859688690,8218613927", "8218613927,9001")).toEqual(["1859688690", "8218613927", "9001"]);
    expect(getAdminNotificationChatIdsFromValues("", "", "1859688690,8218613927")).toEqual(["1859688690", "8218613927"]);
    expect(getAdminNotificationChatIdsFromValues("", "1859688690,8218613927")).toEqual([]);
  });
});
