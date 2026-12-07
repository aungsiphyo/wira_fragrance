import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin";
import { createAdminProduct, listAdminProducts } from "@/lib/server/admin-service";
import { hasValidCartMutation } from "@/lib/server/cart-security";

export const runtime = "nodejs";

export async function GET() { try { await requireAdminSession(); return NextResponse.json({ ok: true, products: await listAdminProducts() }); } catch { return NextResponse.json({ ok: false, error: "Admin authorization required" }, { status: 403 }); } }
export async function POST(request: Request) { try { const session = await requireAdminSession(); if (!hasValidCartMutation(request, session.telegramUserId)) return NextResponse.json({ ok: false, error: "Invalid request origin" }, { status: 403 }); return NextResponse.json({ ok: true, product: await createAdminProduct(await request.json(), session.telegramUserId) }, { status: 201 }); } catch (error) { return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Product creation failed" }, { status: 400 }); } }

