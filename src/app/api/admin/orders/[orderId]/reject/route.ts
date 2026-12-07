import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/server/admin";
import { hasValidCartMutation } from "@/lib/server/cart-security";
import { PaymentError, rejectPayment } from "@/lib/server/payment";
import { processPendingNotifications } from "@/lib/server/notifications";

const bodySchema = z.object({ reason: z.string().trim().min(1).max(500) });

export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  try {
    const session = await requireAdminSession();
    if (!hasValidCartMutation(request, session.telegramUserId)) return NextResponse.json({ ok: false, error: "Invalid request origin" }, { status: 403 });
    const result = await rejectPayment({ orderId: (await params).orderId, adminTelegramId: session.telegramUserId, ...bodySchema.parse(await request.json()) });
    await processPendingNotifications();
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    if (error instanceof PaymentError) return NextResponse.json({ ok: false, error: error.message, code: error.code }, { status: error.status });
    return NextResponse.json({ ok: false, error: "Payment rejection failed" }, { status: 409 });
  }
}

