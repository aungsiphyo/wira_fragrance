import { Bot } from "grammy";
import { beforeEach, describe, expect, it } from "vitest";
import { configureBot, telegramCommands } from "@/lib/server/telegram";

beforeEach(() => {
  process.env.DATABASE_URL = "postgresql://test";
  process.env.TELEGRAM_BOT_TOKEN = "test-token";
  process.env.TELEGRAM_BOT_USERNAME = "test_bot";
  process.env.TELEGRAM_WEBHOOK_SECRET = "webhook-secret";
  process.env.ADMIN_TELEGRAM_IDS = "";
  process.env.ADMIN_CHAT_ID = "";
  process.env.SESSION_SECRET = "01234567890123456789012345678901";
  process.env.APP_URL = "http://localhost:3000";
});

describe("Telegram customer commands", () => {
  it("registers /start, /help and /myid without admin configuration", () => {
    const bot = new Bot("test-token", { botInfo: { id: 999, is_bot: true, first_name: "Test Bot", username: "test_bot", can_join_groups: false, can_read_all_group_messages: false, supports_inline_queries: false, can_connect_to_business: false, has_main_web_app: false } });
    expect(() => configureBot(bot)).not.toThrow();
    expect(telegramCommands.map(({ command }) => command)).toEqual(["start", "help", "myid", "admin"]);
  });
});
