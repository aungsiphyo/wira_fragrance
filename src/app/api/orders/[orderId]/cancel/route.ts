import { NextResponse } from "next/server";
import { hasValidCartMutation } from "@/lib/server/cart-security";
import { withTrustedCors } from "@/lib/server/cors";
import { cancelOrder, OrderError } from "@/lib/server/orders";
import { requireSession } from "@/lib/server/session";

export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  let session;
  try { session = await requireSession(); } catch { return withTrustedCors(request, NextResponse.json({ ok: false, error: "Authentication required", code: "AUTH_REQUIRED" }, { status: 401 })); }
  if (!hasValidCartMutation(request, session.telegramUserId)) return withTrustedCors(request, NextResponse.json({ ok: false, error: "Invalid request origin", code: "INVALID_ORIGIN" }, { status: 403 }));
  try {
    const { orderId } = await params;
    return withTrustedCors(request, NextResponse.json({ ok: true, order: await cancelOrder(session.telegramUserId, orderId) }));
  } catch (error) {
    if (error instanceof OrderError) return withTrustedCors(request, NextResponse.json({ ok: false, error: error.message, code: error.code }, { status: error.status }));
    return withTrustedCors(request, NextResponse.json({ ok: false, error: "Order could not be cancelled", code: "TEMPORARY_UNAVAILABLE" }, { status: 503 }));
  }
}
