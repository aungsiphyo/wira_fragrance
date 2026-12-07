import { NextResponse } from "next/server";
import { withTrustedCors } from "@/lib/server/cors";
import { getPaymentOrder, PaymentError } from "@/lib/server/payment";
import { requireSession } from "@/lib/server/session";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  let session;
  try { session = await requireSession(); } catch { return withTrustedCors(request, NextResponse.json({ ok: false, error: "Authentication required" }, { status: 401 })); }
  try {
    const { orderId } = await params;
    return withTrustedCors(request, NextResponse.json({ ok: true, payment: await getPaymentOrder(session.telegramUserId, orderId) }, { headers: { "cache-control": "no-store" } }));
  } catch (error) {
    if (error instanceof PaymentError) return withTrustedCors(request, NextResponse.json({ ok: false, error: error.message, code: error.code }, { status: error.status }));
    return withTrustedCors(request, NextResponse.json({ ok: false, error: "Payment information is temporarily unavailable" }, { status: 503 }));
  }
}

