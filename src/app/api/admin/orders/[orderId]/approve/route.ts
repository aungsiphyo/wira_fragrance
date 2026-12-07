import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/server/admin";
import { hasValidCartMutation } from "@/lib/server/cart-security";
import { approvePayment, PaymentError } from "@/lib/server/payment";
import { processPendingNotifications } from "@/lib/server/notifications";

const bodySchema = z.object({ verifiedAmountMmk: z.number().int().positive(), transactionReference: z.string().min(4).max(80), resolveException: z.boolean().optional() });

export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  try {
    const session = await requireAdminSession();
    if (!hasValidCartMutation(request, session.telegramUserId)) return NextResponse.json({ ok: false, error: "Invalid request origin" }, { status: 403 });
    const body = bodySchema.parse(await request.json());
    const result = await approvePayment({ ...body, orderId: (await params).orderId, adminTelegramId: session.telegramUserId });
    await processPendingNotifications();
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    if (error instanceof PaymentError) return NextResponse.json({ ok: false, error: error.message, code: error.code }, { status: error.status });
    return NextResponse.json({ ok: false, error: "Payment approval failed" }, { status: 409 });
  }
}
