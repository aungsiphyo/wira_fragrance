import { NextResponse } from "next/server";
import { z } from "zod";
import { draftSchema } from "@/features/checkout/validation";
import { hasValidCartMutation } from "@/lib/server/cart-security";
import { withTrustedCors } from "@/lib/server/cors";
import { OrderError, saveCheckoutDraft } from "@/lib/server/orders";
import { requireSession } from "@/lib/server/session";

export const runtime = "nodejs";

async function readBody(request: Request) {
  try { return await request.json(); } catch { return {}; }
}

export async function PUT(request: Request) {
  let session;
  try { session = await requireSession(); } catch { return withTrustedCors(request, NextResponse.json({ ok: false, error: "Authentication required", code: "AUTH_REQUIRED" }, { status: 401 })); }
  if (!hasValidCartMutation(request, session.telegramUserId)) return withTrustedCors(request, NextResponse.json({ ok: false, error: "Invalid request origin", code: "INVALID_ORIGIN" }, { status: 403 }));
  try {
    const input = draftSchema.parse(await readBody(request));
    return withTrustedCors(request, NextResponse.json({ ok: true, draft: await saveCheckoutDraft(session.telegramUserId, input) }));
  } catch (error) {
    if (error instanceof z.ZodError) return withTrustedCors(request, NextResponse.json({ ok: false, error: "Invalid checkout details", code: "INVALID_CHECKOUT" }, { status: 400 }));
    if (error instanceof OrderError) return withTrustedCors(request, NextResponse.json({ ok: false, error: error.message, code: error.code }, { status: error.status }));
    return withTrustedCors(request, NextResponse.json({ ok: false, error: "Checkout details could not be saved", code: "TEMPORARY_UNAVAILABLE" }, { status: 503 }));
  }
}
