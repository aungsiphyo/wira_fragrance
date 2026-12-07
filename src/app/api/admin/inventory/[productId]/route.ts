import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/server/admin";
import { adjustInventory } from "@/lib/server/admin-service";
import { hasValidCartMutation } from "@/lib/server/cart-security";

const bodySchema = z.object({ delta: z.number().int().min(-100000).max(100000).refine((value) => value !== 0), reason: z.enum(["RESTOCK", "MANUAL_ADJUSTMENT"]), note: z.string().trim().min(1).max(500) });

export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ productId: string }> }) { try { const session = await requireAdminSession(); if (!hasValidCartMutation(request, session.telegramUserId)) return NextResponse.json({ ok: false, error: "Invalid request origin" }, { status: 403 }); const body = bodySchema.parse(await request.json()); return NextResponse.json({ ok: true, product: await adjustInventory((await params).productId, body.delta, body.reason, body.note, session.telegramUserId) }); } catch (error) { return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Inventory update failed" }, { status: 400 }); } }

