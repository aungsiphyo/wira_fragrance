import { NextResponse } from "next/server";
import { isAdminTelegramId } from "@/lib/server/admin";
import { downloadPrivateObject } from "@/lib/server/storage";
import { getReceiptAccess, PaymentError } from "@/lib/server/payment";
import { requireSession } from "@/lib/server/session";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ receiptId: string }> }) {
  try {
    const session = await requireSession();
    const admin = isAdminTelegramId(session.telegramUserId);
    const { receiptId } = await params;
    const receipt = await getReceiptAccess(session.telegramUserId, receiptId, admin);
    const object = await downloadPrivateObject(receipt.key);
    return new Response(object.bytes, { headers: { "content-type": receipt.mimeType, "cache-control": "private, no-store", "content-disposition": "inline" } });
  } catch (error) {
    if (error instanceof PaymentError) return NextResponse.json({ ok: false, error: error.message }, { status: error.status });
    return NextResponse.json({ ok: false, error: "Receipt is temporarily unavailable" }, { status: 503 });
  }
}

