import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/server/admin";
import { hasValidCartMutation } from "@/lib/server/cart-security";
import { transitionFulfillment } from "@/lib/server/admin-service";
import { processPendingNotifications } from "@/lib/server/notifications";

const bodySchema = z.object({ status: z.string(), note: z.string().max(500).nullable().optional() });

export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  try {
    const session = await requireAdminSession();
    if (!hasValidCartMutation(request, session.telegramUserId)) return NextResponse.json({ ok: false, error: "Invalid request origin" }, { status: 403 });
    const body = bodySchema.parse(await request.json());
    const order = await transitionFulfillment((await params).orderId, body.status, body.note ?? null, session.telegramUserId);
    await processPendingNotifications();
    return NextResponse.json({ ok: true, order });
  } catch (error) { return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Fulfillment update failed" }, { status: 409 }); }
}

