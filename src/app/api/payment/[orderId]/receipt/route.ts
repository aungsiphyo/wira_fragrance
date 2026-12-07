import { NextResponse } from "next/server";
import { hasValidCartMutation } from "@/lib/server/cart-security";
import { withTrustedCors } from "@/lib/server/cors";
import { PaymentError, submitReceipt } from "@/lib/server/payment";
import { requireSession } from "@/lib/server/session";

export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  let session;
  try { session = await requireSession(); } catch { return withTrustedCors(request, NextResponse.json({ ok: false, error: "Authentication required" }, { status: 401 })); }
  if (!hasValidCartMutation(request, session.telegramUserId)) return withTrustedCors(request, NextResponse.json({ ok: false, error: "Invalid request origin" }, { status: 403 }));
  try {
    const form = await request.formData();
    const file = form.get("receipt");
    if (!(file instanceof File)) throw new PaymentError("Receipt ပုံရွေးပေးပါ", "INVALID_RECEIPT", 400);
    const { orderId } = await params;
    const submissionKey = request.headers.get("x-wira-submission-key")?.trim() || (typeof form.get("submissionKey") === "string" ? String(form.get("submissionKey")) : "");
    if (!submissionKey || submissionKey.length > 120) throw new PaymentError("Submission key မမှန်ပါ", "INVALID_RECEIPT", 400);
    const result = await submitReceipt({ telegramUserId: session.telegramUserId, orderId, source: "MINI_APP", submissionKey, bytes: new Uint8Array(await file.arrayBuffer()), declaredMimeType: file.type });
    return withTrustedCors(request, NextResponse.json({ ok: true, receipt: result }));
  } catch (error) {
    if (error instanceof PaymentError) return withTrustedCors(request, NextResponse.json({ ok: false, error: error.message, code: error.code }, { status: error.status }));
    return withTrustedCors(request, NextResponse.json({ ok: false, error: "Receipt upload is temporarily unavailable" }, { status: 503 }));
  }
}

