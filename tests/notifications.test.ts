import { beforeEach, describe, expect, it, vi } from "vitest";

const { findMany, updateMany } = vi.hoisted(() => ({ findMany: vi.fn(), updateMany: vi.fn() }));

vi.mock("@/lib/server/db", () => ({ db: { notification: { findMany, updateMany } } }));
vi.mock("@/lib/server/storage", () => ({ downloadPrivateObject: vi.fn() }));

import { processPendingNotifications } from "@/lib/server/notifications";

const job = {
  id: "notification-1",
  eventKey: "payment-approved:order-1",
  recipientKey: "telegram:123",
  orderId: null,
  state: "PENDING" as const,
  attempts: 0,
  nextAttemptAt: new Date("2026-12-08T00:00:00.000Z"),
};

beforeEach(() => {
  findMany.mockReset();
  updateMany.mockReset();
});

describe("notification outbox claiming", () => {
  it("allows only one concurrent processor to claim a job", async () => {
    let claims = 0;
    findMany.mockResolvedValue([job]);
    updateMany.mockImplementation(async ({ where, data }: { where: { id?: string; state?: string }; data: { state?: string } }) => {
      if (!where.id && data.state === "PENDING") return { count: 0 };
      if (data.state === "PROCESSING") {
        claims += 1;
        return { count: claims === 1 ? 1 : 0 };
      }
      return { count: 1 };
    });

    const [first, second] = await Promise.all([processPendingNotifications(1), processPendingNotifications(1)]);

    expect(claims).toBe(2);
    expect(first.claimed + second.claimed).toBe(1);
    expect(first.failed + second.failed).toBe(1);
  });
});
