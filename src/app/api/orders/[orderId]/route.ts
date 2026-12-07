import { NextResponse } from "next/server";
import { withTrustedCors } from "@/lib/server/cors";
import { getOrder, OrderError } from "@/lib/server/orders";
import { requireSession } from "@/lib/server/session";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  let session;
  try { session = await requireSession(); } catch { return withTrustedCors(request, NextResponse.json({ ok: false, error: "Authentication required", code: "AUTH_REQUIRED" }, { status: 401 })); }
  try {
    const { orderId } = await params;
    return withTrustedCors(request, NextResponse.json({ ok: true, order: await getOrder(session.telegramUserId, orderId) }, { headers: { "cache-control": "no-store" } }));
  } catch (error) {
    if (error instanceof OrderError) return withTrustedCors(request, NextResponse.json({ ok: false, error: error.message, code: error.code }, { status: error.status }));
    return withTrustedCors(request, NextResponse.json({ ok: false, error: "Order is temporarily unavailable", code: "TEMPORARY_UNAVAILABLE" }, { status: 503 }));
  }
}
