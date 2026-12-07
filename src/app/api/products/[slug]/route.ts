import { NextResponse } from "next/server";
import { getActiveProduct } from "@/features/catalog/server";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const product = await getActiveProduct((await params).slug);
  if (!product) return NextResponse.json({ ok: false, error: "Product not found" }, { status: 404 });
  return NextResponse.json({ ok: true, product }, { headers: { "cache-control": "no-store" } });
}
