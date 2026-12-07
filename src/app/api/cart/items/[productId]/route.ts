import { NextResponse } from "next/server";
import { z } from "zod";
import { addCartItem, CartError, removeCartItem, setCartItemQuantity } from "@/lib/server/cart";
import { hasValidCartMutation } from "@/lib/server/cart-security";
import { handleCartPreflight, withTrustedCors } from "@/lib/server/cors";
import { requireSession } from "@/lib/server/session";

export const runtime = "nodejs";

const addSchema = z.object({ quantity: z.coerce.number().int().min(1).max(20).default(1) });
const setSchema = z.object({ quantity: z.coerce.number().int().min(0).max(20) });

async function sessionOrResponse() {
  try {
    return { session: await requireSession() };
  } catch {
    return { response: NextResponse.json({ ok: false, error: "Authentication required", code: "AUTH_REQUIRED" }, { status: 401 }) };
  }
}

async function bodyOrEmpty(request: Request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

function errorResponse(error: unknown) {
  if (error instanceof CartError) return NextResponse.json({ ok: false, error: error.message, code: error.code }, { status: error.status });
  if (error instanceof z.ZodError) return NextResponse.json({ ok: false, error: "Invalid cart quantity", code: "INVALID_QUANTITY" }, { status: 400 });
  return NextResponse.json({ ok: false, error: "Cart update failed" }, { status: 503 });
}

function response(request: Request, body: unknown, init?: ResponseInit) {
  return withTrustedCors(request, NextResponse.json(body, init));
}

export function OPTIONS(request: Request) {
  return handleCartPreflight(request);
}

export async function POST(request: Request, { params }: { params: Promise<{ productId: string }> }) {
  const result = await sessionOrResponse();
  if (result.response) return withTrustedCors(request, result.response);
  if (!hasValidCartMutation(request, result.session.telegramUserId)) return response(request, { ok: false, error: "Invalid request origin" }, { status: 403 });
  try {
    const body = addSchema.parse(await bodyOrEmpty(request));
    return response(request, await addCartItem(result.session.telegramUserId, (await params).productId, body.quantity));
  } catch (error) {
    return withTrustedCors(request, errorResponse(error));
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ productId: string }> }) {
  const result = await sessionOrResponse();
  if (result.response) return withTrustedCors(request, result.response);
  if (!hasValidCartMutation(request, result.session.telegramUserId)) return response(request, { ok: false, error: "Invalid request origin" }, { status: 403 });
  try {
    const body = setSchema.parse(await bodyOrEmpty(request));
    return response(request, await setCartItemQuantity(result.session.telegramUserId, (await params).productId, body.quantity));
  } catch (error) {
    return withTrustedCors(request, errorResponse(error));
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ productId: string }> }) {
  const result = await sessionOrResponse();
  if (result.response) return withTrustedCors(request, result.response);
  if (!hasValidCartMutation(request, result.session.telegramUserId)) return response(request, { ok: false, error: "Invalid request origin" }, { status: 403 });
  try {
    return response(request, await removeCartItem(result.session.telegramUserId, (await params).productId));
  } catch (error) {
    return withTrustedCors(request, errorResponse(error));
  }
}
