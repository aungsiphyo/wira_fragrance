import { NextResponse } from "next/server";
import { downloadPrivateObject } from "@/lib/server/storage";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const key = new URL(request.url).searchParams.get("key") ?? "";
  if (!key.startsWith("catalog/") || key.includes("..")) return NextResponse.json({ ok: false, error: "Invalid image key" }, { status: 400 });
  try { const object = await downloadPrivateObject(key); return new Response(object.bytes, { headers: { "content-type": object.contentType, "cache-control": "public, max-age=3600" } }); }
  catch { return NextResponse.json({ ok: false, error: "Image not found" }, { status: 404 }); }
}

