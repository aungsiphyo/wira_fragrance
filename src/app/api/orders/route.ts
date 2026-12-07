import { NextResponse } from "next/server";
import { z } from "zod";
import { orderRequestSchema } from "@/features/checkout/validation";
import { hasValidCartMutation } from "@/lib/server/cart-security";
import { withTrustedCors } from "@/lib/server/cors";
import { createOrder, listOrders, OrderError } from "@/lib/server/orders";
import { requireSession } from "@/lib/server/session";

export const runtime = "nodejs";

async function readBody(request: Request) {
  try { return await request.json(); } catch { return {}; }
}

export async function GET(request: Request) {
  let session;
  try { session = await requireSession(); } catch { return withTrustedCors(request, NextResponse.json({ ok: false, error: "Authentication required", code: "AUTH_REQUIRED" }, { status: 401 })); }
  try {
    return withTrustedCors(request, NextResponse.json({ ok: true, orders: await listOrders(session.telegramUserId) }, { headers: { "cache-control": "no-store" } }));
  } catch (error) {
    if (error instanceof OrderError) return withTrustedCors(request, NextResponse.json({ ok: false, error: error.message, code: error.code }, { status: error.status }));
    return withTrustedCors(request, NextResponse.json({ ok: false, error: "Orders are temporarily unavailable", code: "TEMPORARY_UNAVAILABLE" }, { status: 503 }));
  }
}

export async function POST(request: Request) {
  let session;
  try { session = await requireSession(); } catch { return withTrustedCors(request, NextResponse.json({ ok: false, error: "Authentication required", code: "AUTH_REQUIRED" }, { status: 401 })); }
  if (!hasValidCartMutation(request, session.telegramUserId)) return withTrustedCors(request, NextResponse.json({ ok: false, error: "Invalid request origin", code: "INVALID_ORIGIN" }, { status: 403 }));
  try {
    const input = orderRequestSchema.parse(await readBody(request));
    return withTrustedCors(request, NextResponse.json({ ok: true, order: await createOrder(session.telegramUserId, input) }, { status: 201 }));
  } catch (error) {
    if (error instanceof z.ZodError) return withTrustedCors(request, NextResponse.json({ ok: false, error: "Invalid checkout details", code: "INVALID_CHECKOUT" }, { status: 400 }));
    if (error instanceof OrderError) return withTrustedCors(request, NextResponse.json({ ok: false, error: error.message, code: error.code }, { status: error.status }));
    return withTrustedCors(request, NextResponse.json({ ok: false, error: "Order could not be created", code: "TEMPORARY_UNAVAILABLE" }, { status: 503 }));
  }
}
