import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin";
import { getAdminOrder } from "@/lib/server/admin-service";

export const runtime = "nodejs";

export async function GET(_: Request, { params }: { params: Promise<{ orderId: string }> }) {
  try { await requireAdminSession(); return NextResponse.json({ ok: true, order: await getAdminOrder((await params).orderId) }, { headers: { "cache-control": "no-store" } }); }
  catch (error) { return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Admin authorization required" }, { status: 403 }); }
}

