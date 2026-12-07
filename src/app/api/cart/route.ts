import { NextResponse } from "next/server";
import { CartError, getCartResponse } from "@/lib/server/cart";
import { withTrustedCors } from "@/lib/server/cors";
import { requireSession } from "@/lib/server/session";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await requireSession().catch(() => null);
  if (!session) return withTrustedCors(request, NextResponse.json({ ok: false, error: "Authentication required", code: "AUTH_REQUIRED" }, { status: 401 }));
  try {
    return withTrustedCors(request, NextResponse.json(await getCartResponse(session.telegramUserId), { headers: { "cache-control": "no-store" } }));
  } catch (error) {
    if (error instanceof CartError) return withTrustedCors(request, NextResponse.json({ ok: false, error: error.message, code: error.code }, { status: error.status }));
    return withTrustedCors(request, NextResponse.json({ ok: false, error: "Cart is temporarily unavailable" }, { status: 503 }));
  }
}
