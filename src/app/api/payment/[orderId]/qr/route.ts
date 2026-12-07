import { NextResponse } from "next/server";
import { getPaymentQr, PaymentError } from "@/lib/server/payment";
import { requireSession } from "@/lib/server/session";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  try {
    const session = await requireSession();
    const { orderId } = await params;
    const qr = await getPaymentQr(session.telegramUserId, orderId);
    return new Response(qr.bytes, { headers: { "content-type": qr.contentType, "cache-control": "private, no-store", "content-disposition": "inline" } });
  } catch (error) {
    if (error instanceof PaymentError) return NextResponse.json({ ok: false, error: error.message, code: error.code }, { status: error.status });
    return NextResponse.json({ ok: false, error: "Payment QR is temporarily unavailable" }, { status: 503 });
  }
}

