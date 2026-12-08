import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin";
import { listInventoryMovements } from "@/lib/server/admin-service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    await requireAdminSession();
    const productId = new URL(request.url).searchParams.get("productId")?.trim();
    if (!productId) return NextResponse.json({ ok: false, error: "Product is required" }, { status: 400 });
    return NextResponse.json({ ok: true, movements: await listInventoryMovements(productId) }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Inventory history unavailable" }, { status: 403 });
  }
}
