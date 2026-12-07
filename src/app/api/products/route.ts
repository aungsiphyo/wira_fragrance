import { NextResponse } from "next/server";
import { getActiveProducts } from "@/features/catalog/server";

export const runtime = "nodejs";

export async function GET() {
  try {
    return NextResponse.json({ ok: true, products: await getActiveProducts() }, { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: false, error: "Catalog is temporarily unavailable" }, { status: 503 });
  }
}
