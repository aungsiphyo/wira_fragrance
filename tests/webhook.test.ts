import { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { create, updateMany, update, handleUpdate } = vi.hoisted(() => ({ create: vi.fn(), updateMany: vi.fn(), update: vi.fn(), handleUpdate: vi.fn() }));

vi.mock("@/lib/server/db", () => ({ db: { webhookUpdate: { create, updateMany, update } } }));
vi.mock("@/lib/server/telegram", () => ({ ensureBotInitialized: async () => ({ handleUpdate }) }));

import { POST } from "@/app/api/telegram/webhook/route";

beforeEach(() => {
  process.env.DATABASE_URL = "postgresql://test";
  process.env.TELEGRAM_BOT_TOKEN = "test-token";
  process.env.TELEGRAM_BOT_USERNAME = "test_bot";
  process.env.TELEGRAM_WEBHOOK_SECRET = "webhook-secret";
  process.env.ADMIN_TELEGRAM_IDS = "42";
  process.env.ADMIN_CHAT_ID = "42";
  process.env.SESSION_SECRET = "01234567890123456789012345678901";
  process.env.APP_URL = "http://localhost:3000";
  create.mockReset(); updateMany.mockReset(); update.mockReset(); handleUpdate.mockReset();
  update.mockResolvedValue({});
  handleUpdate.mockResolvedValue(undefined);
});

describe("Telegram webhook", () => {
  it("rejects an invalid secret and processes only one concurrent duplicate", async () => {
    const invalid = await POST(new Request("http://localhost/api/telegram/webhook", { method: "POST", body: JSON.stringify({ update_id: 10 }), headers: { "content-type": "application/json" } }));
    expect(invalid.status).toBe(401);

    create.mockImplementationOnce(async () => undefined).mockImplementationOnce(async () => { throw new Prisma.PrismaClientKnownRequestError("duplicate", { code: "P2002", clientVersion: "6" }); });
    updateMany.mockResolvedValue({ count: 0 });
    const request = () => POST(new Request("http://localhost/api/telegram/webhook", { method: "POST", body: JSON.stringify({ update_id: 11, message: { text: "/help" } }), headers: { "content-type": "application/json", "x-telegram-bot-api-secret-token": "webhook-secret" } }));
    const responses = await Promise.all([request(), request()]);
    expect(responses.every((response) => response.status === 200)).toBe(true);
    expect(handleUpdate).toHaveBeenCalledTimes(1);
  });

  it("marks failed processing retryable", async () => {
    create.mockRejectedValue(new Prisma.PrismaClientKnownRequestError("duplicate", { code: "P2002", clientVersion: "6" }));
    updateMany.mockResolvedValue({ count: 1 });
    handleUpdate.mockRejectedValue(new Error("temporary Telegram failure"));
    const response = await POST(new Request("http://localhost/api/telegram/webhook", { method: "POST", body: JSON.stringify({ update_id: 12 }), headers: { "x-telegram-bot-api-secret-token": "webhook-secret" } }));
    expect(response.status).toBe(500);
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ state: "FAILED" }) }));
  });
});
