import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin";
import { hasValidCartMutation } from "@/lib/server/cart-security";
import { db } from "@/lib/server/db";
import { validateReceiptImage, PaymentError } from "@/lib/server/payment";
import { deletePrivateObject, uploadPrivateObject } from "@/lib/server/storage";

export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ productId: string }> }) {
  try {
    const session = await requireAdminSession();
    if (!hasValidCartMutation(request, session.telegramUserId)) return NextResponse.json({ ok: false, error: "Invalid request origin" }, { status: 403 });
    const productId = (await params).productId;
    const product = await db.product.findUnique({ where: { id: productId }, select: { slug: true, imageReference: true } });
    if (!product) return NextResponse.json({ ok: false, error: "Product not found" }, { status: 404 });
    const form = await request.formData(); const file = form.get("image");
    if (!(file instanceof File)) throw new PaymentError("Product image is required", "INVALID_RECEIPT", 400);
    const validated = validateReceiptImage(new Uint8Array(await file.arrayBuffer()), file.type);
    const extension = validated.mimeType === "image/jpeg" ? "jpg" : validated.mimeType === "image/png" ? "png" : "webp";
    const key = `catalog/${product.slug}/${randomBytes(12).toString("hex")}.${extension}`;
    await uploadPrivateObject(key, validated.bytes, validated.mimeType);
    try {
      await db.product.update({ where: { id: productId }, data: { imageReference: `/api/catalog/images?key=${encodeURIComponent(key)}` } });
    } catch (error) { await deletePrivateObject(key).catch(() => undefined); throw error; }
    return NextResponse.json({ ok: true, imageReference: `/api/catalog/images?key=${encodeURIComponent(key)}` });
  } catch (error) { if (error instanceof PaymentError) return NextResponse.json({ ok: false, error: error.message }, { status: error.status }); return NextResponse.json({ ok: false, error: "Product image upload failed" }, { status: 503 }); }
}

