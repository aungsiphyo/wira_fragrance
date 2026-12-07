import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin";
import { hasValidCartMutation } from "@/lib/server/cart-security";
import { db } from "@/lib/server/db";
import { validateReceiptImage, PaymentError } from "@/lib/server/payment";
import { uploadPrivateObject } from "@/lib/server/storage";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const session = await requireAdminSession();
    if (!hasValidCartMutation(request, session.telegramUserId)) return NextResponse.json({ ok: false, error: "Invalid request origin" }, { status: 403 });
    const file = (await request.formData()).get("qr");
    if (!(file instanceof File)) throw new PaymentError("QR ပုံလိုအပ်ပါတယ်", "INVALID_RECEIPT", 400);
    const validated = validateReceiptImage(new Uint8Array(await file.arrayBuffer()), file.type);
    const extension = validated.mimeType === "image/jpeg" ? "jpg" : validated.mimeType === "image/png" ? "png" : "webp";
    const key = `payment/qr/${new Date().toISOString().slice(0, 10)}/${randomBytes(12).toString("hex")}.${extension}`;
    await uploadPrivateObject(key, validated.bytes, validated.mimeType);
    await db.shopSettings.upsert({ where: { id: "default" }, update: { merchantQrReference: key }, create: { id: "default", merchantQrReference: key, isDevelopment: true } });
    await db.auditEvent.create({ data: { actor: session.telegramUserId.toString(), action: "PAYMENT_QR_UPDATED", entityId: "default" } });
    return NextResponse.json({ ok: true });
  } catch (error) { if (error instanceof PaymentError) return NextResponse.json({ ok: false, error: error.message }, { status: error.status }); return NextResponse.json({ ok: false, error: "QR upload failed" }, { status: 503 }); }
}

