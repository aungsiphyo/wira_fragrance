import { NextResponse } from "next/server";
import { getCheckoutState, OrderError } from "@/lib/server/orders";
import { withTrustedCors } from "@/lib/server/cors";
import { requireSession } from "@/lib/server/session";

export const runtime = "nodejs";

export async function GET(request: Request) {
  let session;
  try { session = await requireSession(); } catch { return withTrustedCors(request, NextResponse.json({ ok: false, error: "Authentication required", code: "AUTH_REQUIRED" }, { status: 401 })); }
  try {
    return withTrustedCors(request, NextResponse.json(await getCheckoutState(session.telegramUserId), { headers: { "cache-control": "no-store" } }));
  } catch (error) {
    if (error instanceof OrderError) return withTrustedCors(request, NextResponse.json({ ok: false, error: error.message, code: error.code }, { status: error.status }));
    return withTrustedCors(request, NextResponse.json({ ok: false, error: "Checkout is temporarily unavailable", code: "TEMPORARY_UNAVAILABLE" }, { status: 503 }));
  }
}
