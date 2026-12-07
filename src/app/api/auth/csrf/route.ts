import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin";
import { createCsrfToken } from "@/lib/server/csrf";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await requireAdminSession();
    return NextResponse.json(
      { ok: true, csrfToken: createCsrfToken(session.telegramUserId) },
      { headers: { "cache-control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ ok: false, error: "Admin authorization required" }, { status: 403 });
  }
}
