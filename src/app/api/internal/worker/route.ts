import { NextResponse } from "next/server";
import { getEnv } from "@/lib/server/env";
import { processPendingNotifications } from "@/lib/server/notifications";
import { reconcileExpiredReservations } from "@/lib/server/reservations";
import { hasValidSchedulerSecret } from "@/lib/server/scheduler-security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let schedulerSecret: string | undefined;
  try {
    schedulerSecret = getEnv().SCHEDULER_SECRET;
  } catch {
    return NextResponse.json({ ok: false, error: "Worker configuration is unavailable" }, { status: 503 });
  }
  if (!schedulerSecret) return NextResponse.json({ ok: false, error: "Worker is not configured" }, { status: 503 });
  if (!hasValidSchedulerSecret(request, schedulerSecret)) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const startedAt = Date.now();
  try {
    const notifications = await processPendingNotifications();
    const expiredReservations = await reconcileExpiredReservations();
    return NextResponse.json({ ok: true, notifications, expiredReservations, durationMs: Date.now() - startedAt });
  } catch (error) {
    console.error("Scheduled worker failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ ok: false, error: "Scheduled worker failed" }, { status: 503 });
  }
}
