import { describe, expect, it, vi } from "vitest";

const { processPendingNotifications, reconcileExpiredReservations } = vi.hoisted(() => ({
  processPendingNotifications: vi.fn().mockResolvedValue({ reclaimed: 0, claimed: 1, sent: 1, failed: 0 }),
  reconcileExpiredReservations: vi.fn().mockResolvedValue(2),
}));

vi.mock("@/lib/server/env", () => ({ getEnv: () => ({ SCHEDULER_SECRET: "01234567890123456789012345678901" }) }));
vi.mock("@/lib/server/notifications", () => ({ processPendingNotifications }));
vi.mock("@/lib/server/reservations", () => ({ reconcileExpiredReservations }));

import { POST } from "@/app/api/internal/worker/route";

describe("scheduled worker route", () => {
  it("rejects requests without the scheduler secret", async () => {
    const response = await POST(new Request("http://localhost/api/internal/worker", { method: "POST" }));
    expect(response.status).toBe(401);
    expect(processPendingNotifications).not.toHaveBeenCalled();
  });

  it("runs both bounded background jobs for an authorized request", async () => {
    const response = await POST(new Request("http://localhost/api/internal/worker", {
      method: "POST",
      headers: { authorization: "Bearer 01234567890123456789012345678901" },
    }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, notifications: { sent: 1 }, expiredReservations: 2 });
    expect(processPendingNotifications).toHaveBeenCalledOnce();
    expect(reconcileExpiredReservations).toHaveBeenCalledOnce();
  });
});
