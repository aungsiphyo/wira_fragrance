import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin";
import { updateAdminProduct } from "@/lib/server/admin-service";
import { hasValidCartMutation } from "@/lib/server/cart-security";

export const runtime = "nodejs";

export async function PUT(request: Request, { params }: { params: Promise<{ productId: string }> }) { try { const session = await requireAdminSession(); if (!hasValidCartMutation(request, session.telegramUserId)) return NextResponse.json({ ok: false, error: "Invalid request origin" }, { status: 403 }); return NextResponse.json({ ok: true, product: await updateAdminProduct((await params).productId, await request.json(), session.telegramUserId) }); } catch (error) { return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Product update failed" }, { status: 400 }); } }

