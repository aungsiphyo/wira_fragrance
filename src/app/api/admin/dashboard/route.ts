import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin";
import { getAdminDashboard } from "@/lib/server/admin-service";

export const runtime = "nodejs";

export async function GET() {
  try { await requireAdminSession(); return NextResponse.json({ ok: true, dashboard: await getAdminDashboard() }, { headers: { "cache-control": "no-store" } }); }
  catch { return NextResponse.json({ ok: false, error: "Admin authorization required" }, { status: 403 }); }
}

