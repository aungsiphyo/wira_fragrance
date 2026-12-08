import { describe, expect, it } from "vitest";
import { nextNotificationAttempt } from "@/lib/server/notifications";
import { hasValidSchedulerSecret } from "@/lib/server/scheduler-security";

describe("scheduled worker safety", () => {
  it("accepts only the exact scheduler secret from a supported header", () => {
    const expected = "01234567890123456789012345678901";
    expect(hasValidSchedulerSecret(new Request("http://localhost", { headers: { authorization: `Bearer ${expected}` } }), expected)).toBe(true);
    expect(hasValidSchedulerSecret(new Request("http://localhost", { headers: { "x-wira-scheduler-secret": expected } }), expected)).toBe(true);
    expect(hasValidSchedulerSecret(new Request("http://localhost", { headers: { authorization: "Bearer wrong-secret" } }), expected)).toBe(false);
    expect(hasValidSchedulerSecret(new Request("http://localhost"), expected)).toBe(false);
  });

  it("uses bounded backoff without exposing delivery details", () => {
    const now = new Date("2026-12-08T00:00:00.000Z");
    expect(nextNotificationAttempt(1, now).toISOString()).toBe("2026-12-08T00:00:30.000Z");
    expect(nextNotificationAttempt(2, now).toISOString()).toBe("2026-12-08T00:05:00.000Z");
    expect(nextNotificationAttempt(3, now).toISOString()).toBe("2026-12-08T00:30:00.000Z");
  });
});
