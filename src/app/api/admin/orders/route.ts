import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin";
import { listAdminOrders } from "@/lib/server/admin-service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try { await requireAdminSession(); const url = new URL(request.url); return NextResponse.json({ ok: true, ...await listAdminOrders(url.searchParams.get("status") ?? undefined, url.searchParams.get("cursor") ?? undefined) }, { headers: { "cache-control": "no-store" } }); }
  catch { return NextResponse.json({ ok: false, error: "Admin authorization required" }, { status: 403 }); }
}

