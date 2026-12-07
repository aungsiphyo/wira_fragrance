import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin";
import { hasValidCartMutation } from "@/lib/server/cart-security";
import { getAdminSettings, updateAdminSettings } from "@/lib/server/admin-service";

export const runtime = "nodejs";

export async function GET() { try { await requireAdminSession(); return NextResponse.json({ ok: true, settings: await getAdminSettings() }, { headers: { "cache-control": "no-store" } }); } catch { return NextResponse.json({ ok: false, error: "Admin authorization required" }, { status: 403 }); } }
export async function PUT(request: Request) { try { const session = await requireAdminSession(); if (!hasValidCartMutation(request, session.telegramUserId)) return NextResponse.json({ ok: false, error: "Invalid request origin" }, { status: 403 }); return NextResponse.json({ ok: true, settings: await updateAdminSettings(await request.json(), session.telegramUserId) }); } catch (error) { return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Settings update failed" }, { status: 400 }); } }

