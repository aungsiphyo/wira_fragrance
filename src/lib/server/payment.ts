import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { Prisma, type ReceiptSource } from "@prisma/client";
import { z } from "zod";
import { assertAdminTelegramId } from "@/lib/server/admin";
import { db } from "@/lib/server/db";
import { getAdminNotificationChatIds, getAdminTelegramIds, getDeploymentEnvironment } from "@/lib/server/env";
import { deletePrivateObject, downloadPrivateObject, uploadPrivateObject } from "@/lib/server/storage";

export const MAX_RECEIPT_BYTES = 5_000_000;

export class PaymentError extends Error {
  constructor(
    message: string,
    public readonly code: "NOT_FOUND" | "FORBIDDEN" | "INVALID_RECEIPT" | "INVALID_STATE" | "AMOUNT_MISMATCH" | "DUPLICATE_REFERENCE" | "INSUFFICIENT_STOCK" | "TEMPORARY_UNAVAILABLE",
    public readonly status: 400 | 403 | 404 | 409 | 413 | 503,
  ) {
    super(message);
  }
}

export type ReceiptValidation = { mimeType: "image/jpeg" | "image/png" | "image/webp"; bytes: Uint8Array; sha256: string };

export function validateReceiptImage(input: Uint8Array, declaredMimeType?: string): ReceiptValidation {
  if (input.byteLength === 0 || input.byteLength > MAX_RECEIPT_BYTES) {
    throw new PaymentError("Receipt file must be 5 MB or smaller", "INVALID_RECEIPT", 413);
  }
  const isJpeg = input[0] === 0xff && input[1] === 0xd8 && input[2] === 0xff;
  const isPng = input.length >= 8 && input.slice(0, 8).every((value, index) => value === [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a][index]);
  const isWebp = input.length >= 12 && new TextDecoder().decode(input.slice(0, 4)) === "RIFF" && new TextDecoder().decode(input.slice(8, 12)) === "WEBP";
  const mimeType = isJpeg ? "image/jpeg" : isPng ? "image/png" : isWebp ? "image/webp" : null;
  if (!mimeType || (declaredMimeType && declaredMimeType !== mimeType)) {
    throw new PaymentError("JPEG, PNG သို့မဟုတ် WebP ပုံသာ တင်နိုင်ပါတယ်", "INVALID_RECEIPT", 400);
  }
  return { mimeType, bytes: input, sha256: createHash("sha256").update(input).digest("hex") };
}

function normalizeReference(value: string) {
  return value.trim().toUpperCase().replaceAll(/[\s-]+/g, "-");
}

export const transactionReferenceSchema = z.string().trim().min(4).max(80).regex(/^[A-Za-z0-9][A-Za-z0-9 _-]*$/);

const orderInclude = {
  items: { orderBy: { id: "asc" as const } },
  payment: true,
  receiptAttempts: { orderBy: { createdAt: "desc" as const } },
} as const;

function isLateStatus(status: string) {
  return status === "EXPIRED" || status === "CANCELLED";
}

async function findOwnedOrder(telegramUserId: bigint, orderId: string) {
  const user = await db.user.findUnique({ where: { telegramUserId }, select: { id: true } });
  if (!user) throw new PaymentError("Authentication required", "FORBIDDEN", 403);
  const order = await db.order.findFirst({ where: { id: orderId, userId: user.id }, include: orderInclude });
  if (!order) throw new PaymentError("Order not found", "NOT_FOUND", 404);
  return { user, order };
}

export async function getPaymentOrder(telegramUserId: bigint, orderId: string) {
  const { order } = await findOwnedOrder(telegramUserId, orderId);
  const settings = await db.shopSettings.findUnique({ where: { id: "default" } });
  if (!settings) throw new PaymentError("Payment settings are not configured", "TEMPORARY_UNAVAILABLE", 503);
  const isTestOrder = order.isTestOrder || Boolean(order.payment?.isTestPayment);
  const paymentEnabledForOrder = !isTestOrder && Boolean(order.merchantQrReference || settings.paymentEnabled);
  return {
    id: order.id,
    publicOrderCode: order.publicOrderCode,
    status: order.status,
    customerName: order.customerName,
    phone: order.phone,
    fulfillmentMethod: order.fulfillmentMethod,
    township: order.township,
    address: order.address,
    subtotalMmk: order.subtotalMmk,
    deliveryFeeMmk: order.deliveryFeeMmk,
    totalMmk: order.totalMmk,
    isTestOrder,
    expiresAt: order.expiresAt.toISOString(),
    createdAt: order.createdAt.toISOString(),
    items: order.items.map((item) => ({
      productId: item.productId,
      productName: item.productNameSnapshot,
      brand: item.brandSnapshot,
      concentration: item.concentrationSnapshot,
      unitPriceMmk: item.unitPriceMmk,
      quantity: item.quantity,
      subtotalMmk: item.unitPriceMmk * item.quantity,
    })),
    payment: {
      status: order.payment?.status ?? "PENDING",
      rejectionReason: order.payment?.rejectionReason ?? null,
      reviewedAt: order.payment?.reviewedAt?.toISOString() ?? null,
      receiptCount: order.receiptAttempts.length,
    },
    settings: {
      paymentEnabled: paymentEnabledForOrder,
      simulationEnabled: isTestOrder,
      merchantName: paymentEnabledForOrder ? order.merchantNameSnapshot ?? settings.merchantName : null,
      merchantPhone: paymentEnabledForOrder ? order.merchantPhoneSnapshot ?? settings.merchantPhone : null,
      paymentInstructions: isTestOrder ? "စမ်းသပ်မှုသာဖြစ်သည် — ငွေအစစ်မလွှဲပါနှင့်။ Test receipt ကိုသာ တင်ပေးပါ။" : paymentEnabledForOrder ? settings.paymentInstructions : null,
      isDevelopment: settings.isDevelopment,
      supportContact: settings.supportContact,
    },
  };
}

export async function getPaymentQr(telegramUserId: bigint, orderId: string) {
  const { order } = await findOwnedOrder(telegramUserId, orderId);
  if (order.isTestOrder || order.payment?.isTestPayment) throw new PaymentError("Test payment မှာ QR မလိုပါ", "NOT_FOUND", 404);
  const settings = await db.shopSettings.findUnique({ where: { id: "default" }, select: { paymentEnabled: true, merchantQrReference: true } });
  const qrReference = order.merchantQrReference ?? (settings?.paymentEnabled ? settings.merchantQrReference : null);
  if (!qrReference) throw new PaymentError("Payment QR မရသေးပါ", "NOT_FOUND", 404);
  const object = await downloadPrivateObject(qrReference);
  return { bytes: object.bytes, contentType: object.contentType || "image/png" };
}

function makeReceiptKey(orderId: string, mimeType: string) {
  const extension = mimeType === "image/jpeg" ? "jpg" : mimeType === "image/png" ? "png" : "webp";
  return `receipts/${orderId}/${new Date().toISOString().slice(0, 10)}/${randomBytes(16).toString("hex")}.${extension}`;
}

async function releaseActiveReservations(tx: Prisma.TransactionClient, orderId: string) {
  const reservations = await tx.reservation.findMany({ where: { orderId, state: "ACTIVE" }, select: { id: true, productId: true, quantity: true } });
  for (const reservation of reservations) {
    const claimed = await tx.reservation.updateMany({ where: { id: reservation.id, state: "ACTIVE" }, data: { state: "RELEASED" } });
    if (claimed.count !== 1) continue;
    const released = await tx.product.updateMany({ where: { id: reservation.productId, reserved: { gte: reservation.quantity } }, data: { reserved: { decrement: reservation.quantity } } });
    if (released.count !== 1) throw new PaymentError("Reservation release failed", "TEMPORARY_UNAVAILABLE", 503);
  }
}

export async function submitReceipt(input: {
  telegramUserId: bigint;
  orderId: string;
  source: ReceiptSource;
  submissionKey: string;
  bytes: Uint8Array;
  declaredMimeType?: string;
  telegramFileId?: string;
  telegramMessageId?: bigint;
}) {
  const validated = validateReceiptImage(input.bytes, input.declaredMimeType);
  const { user, order: initialOrder } = await findOwnedOrder(input.telegramUserId, input.orderId);
  const settings = await db.shopSettings.findUnique({ where: { id: "default" }, select: { paymentEnabled: true } });
  if (getDeploymentEnvironment() === "production" && (initialOrder.isTestOrder || initialOrder.payment?.isTestPayment)) {
    throw new PaymentError("Test payment is unavailable in production", "INVALID_STATE", 409);
  }
  const receiptAllowed = initialOrder.isTestOrder || Boolean(initialOrder.merchantQrReference) || Boolean(settings?.paymentEnabled);
  if (!receiptAllowed) throw new PaymentError("Payment စနစ်ကို မဖွင့်ရသေးပါ", "INVALID_STATE", 409);
  const storageKey = makeReceiptKey(input.orderId, validated.mimeType);
  try {
    await uploadPrivateObject(storageKey, validated.bytes, validated.mimeType);
    const result = await db.$transaction(async (tx) => {
      const existing = await tx.receiptAttempt.findUnique({ where: { orderId_submissionKey: { orderId: input.orderId, submissionKey: input.submissionKey } }, include: { order: { select: { status: true }, }, } });
      if (existing) return { receiptId: existing.id, status: existing.order.status, duplicate: true };
      const order = await tx.order.findFirst({ where: { id: input.orderId, userId: user.id }, include: { payment: true } });
      if (!order || !order.payment) throw new PaymentError("Order not found", "NOT_FOUND", 404);
      const late = isLateStatus(order.status) || order.expiresAt <= new Date();
      const reviewStatus = late ? "PAYMENT_EXCEPTION" : "PAYMENT_REVIEW";
      if (!["PENDING_PAYMENT", "PAYMENT_REVIEW", "PAYMENT_REJECTED", "PAYMENT_EXCEPTION", "EXPIRED", "CANCELLED"].includes(order.status)) {
        throw new PaymentError("This order cannot accept another receipt", "INVALID_STATE", 409);
      }
      if (order.status === "PAYMENT_REVIEW") throw new PaymentError("Receipt is already awaiting verification", "INVALID_STATE", 409);
      if (late && ["PENDING_PAYMENT", "PAYMENT_REJECTED"].includes(order.status)) await releaseActiveReservations(tx, order.id);
      const receipt = await tx.receiptAttempt.create({ data: { orderId: order.id, source: input.source, telegramFileId: input.telegramFileId, telegramMessageId: input.telegramMessageId, privateStorageKey: storageKey, mimeType: validated.mimeType, sizeBytes: validated.bytes.byteLength, sha256: validated.sha256, submissionKey: input.submissionKey } });
      await tx.payment.update({ where: { orderId: order.id }, data: { status: late ? "EXCEPTION" : "REVIEW", rejectionReason: null, reviewedAt: null } });
      await tx.order.update({ where: { id: order.id }, data: { status: reviewStatus } });
      await tx.notification.create({ data: { orderId: order.id, eventKey: `receipt-submitted:${receipt.id}`, recipientKey: `telegram:${input.telegramUserId.toString()}` } });
      const adminChatIds = getAdminNotificationChatIds();
      if (adminChatIds.length > 0) {
        await tx.notification.createMany({
          data: adminChatIds.map((chatId) => ({ orderId: order.id, eventKey: `receipt-review:${receipt.id}`, recipientKey: `admin:${chatId}` })),
        });
      }
      return { receiptId: receipt.id, status: reviewStatus, duplicate: false };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 30_000, maxWait: 10_000 });
    if (result.duplicate) await deletePrivateObject(storageKey).catch(() => undefined);
    return result;
  } catch (error) {
    await deletePrivateObject(storageKey).catch(() => undefined);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw new PaymentError("Receipt submission is already being processed", "INVALID_STATE", 409);
    throw error;
  }
}

export async function getReceiptAccess(telegramUserId: bigint, receiptId: string, admin = false) {
  const user = await db.user.findUnique({ where: { telegramUserId }, select: { id: true } });
  if (!user) throw new PaymentError("Authentication required", "FORBIDDEN", 403);
  const receipt = await db.receiptAttempt.findUnique({ where: { id: receiptId }, include: { order: { select: { userId: true } } } });
  if (!receipt || (!admin && receipt.order.userId !== user.id)) throw new PaymentError("Receipt not found", "NOT_FOUND", 404);
  if (!receipt.privateStorageKey) throw new PaymentError("Receipt file is unavailable", "NOT_FOUND", 404);
  return { key: receipt.privateStorageKey, mimeType: receipt.mimeType ?? "application/octet-stream" };
}

function normalizeAdminReference(value: string) {
  return normalizeReference(value).replaceAll(/[^A-Z0-9-]/g, "");
}

export function normalizeTransactionReference(value: string) {
  const normalized = normalizeAdminReference(value);
  if (!transactionReferenceSchema.safeParse(value).success || normalized.length < 4) throw new PaymentError("KBZPay transaction reference မမှန်ပါ", "INVALID_STATE", 400);
  return normalized;
}

export async function approvePayment(input: { orderId: string; adminTelegramId: bigint; verifiedAmountMmk: number; transactionReference: string; resolveException?: boolean }) {
  assertAdminTelegramId(input.adminTelegramId);
  const reference = normalizeTransactionReference(input.transactionReference);
  const admin = input.adminTelegramId.toString();
  try {
    return await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: input.orderId }, include: { payment: true, items: true, reservations: true, user: { select: { telegramUserId: true } } } });
    if (!order || !order.payment) throw new PaymentError("Order not found", "NOT_FOUND", 404);
    if (order.payment.status === "VERIFIED") {
      return { status: "CONFIRMED" as const, idempotent: true, alreadyProcessed: true };
    }
    if (order.totalMmk !== input.verifiedAmountMmk) throw new PaymentError("လက်ခံရရှိငွေပမာဏ မကိုက်ညီပါ", "AMOUNT_MISMATCH", 409);
    const used = await tx.payment.findFirst({ where: { verifiedTransactionRef: reference, NOT: { orderId: order.id } }, select: { orderId: true } });
    if (used) throw new PaymentError("ဤ transaction reference ကို အသုံးပြုပြီးသားပါ", "DUPLICATE_REFERENCE", 409);
    if (!["PAYMENT_REVIEW", "PAYMENT_EXCEPTION"].includes(order.status)) throw new PaymentError("ဤအော်ဒါကို အတည်ပြု၍ မရပါ", "INVALID_STATE", 409);
    const exception = order.status === "PAYMENT_EXCEPTION";
    if (order.isTestOrder || order.payment.isTestPayment) {
      if (getDeploymentEnvironment() === "production") throw new PaymentError("Test payment is unavailable in production", "INVALID_STATE", 409);
      await tx.payment.update({ where: { orderId: order.id }, data: { status: "VERIFIED", verifiedTransactionRef: reference, verifiedAmountMmk: input.verifiedAmountMmk, verifiedByTelegramId: input.adminTelegramId, reviewedAt: new Date(), rejectionReason: null } });
      await tx.order.update({ where: { id: order.id }, data: { status: "CONFIRMED" } });
      await tx.auditEvent.create({ data: { actor: admin, action: "PAYMENT_APPROVED_TEST", entityId: order.id, metadata: { transactionReference: reference, amountMmk: input.verifiedAmountMmk, isTestOrder: true } } });
      await tx.notification.create({ data: { orderId: order.id, eventKey: `payment-approved:${order.id}`, recipientKey: `telegram:${order.user.telegramUserId.toString()}` } });
      return { status: "CONFIRMED" as const, idempotent: false, alreadyProcessed: false, test: true };
    }
    if (exception && !input.resolveException) throw new PaymentError("Exception order requires explicit resolution", "INVALID_STATE", 409);
    if (!exception && (order.expiresAt <= new Date() || order.reservations.some((reservation) => reservation.state !== "ACTIVE"))) {
      await releaseActiveReservations(tx, order.id);
      await tx.payment.update({ where: { orderId: order.id }, data: { status: "EXCEPTION" } });
      await tx.order.update({ where: { id: order.id }, data: { status: "PAYMENT_EXCEPTION" } });
      throw new PaymentError("Reservation expired; explicit exception resolution is required", "INVALID_STATE", 409);
    }
    if (exception) {
      const settings = await tx.shopSettings.findUnique({ where: { id: "default" } });
      const expiresAt = new Date(Date.now() + (settings?.reservationMinutes ?? 30) * 60_000);
      for (const item of order.items) {
        const reserved = await tx.$executeRaw`UPDATE "Product" SET "reserved" = "reserved" + ${item.quantity}, "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = ${item.productId} AND "active" = true AND ("onHand" - "reserved") >= ${item.quantity}`;
        if (reserved !== 1) throw new PaymentError("Stock is no longer available for exception resolution", "INSUFFICIENT_STOCK", 409);
        await tx.reservation.upsert({ where: { orderId_productId: { orderId: order.id, productId: item.productId } }, update: { state: "ACTIVE", expiresAt }, create: { orderId: order.id, productId: item.productId, quantity: item.quantity, state: "ACTIVE", expiresAt } });
      }
    }
    for (const item of order.items) {
      const changed = await tx.product.updateMany({ where: { id: item.productId, onHand: { gte: item.quantity }, reserved: { gte: item.quantity } }, data: { onHand: { decrement: item.quantity }, reserved: { decrement: item.quantity } } });
      if (changed.count !== 1) throw new PaymentError("Stock is no longer available", "INSUFFICIENT_STOCK", 409);
      const consumed = await tx.reservation.updateMany({ where: { orderId: order.id, productId: item.productId, state: "ACTIVE" }, data: { state: "CONSUMED" } });
      if (consumed.count !== 1) throw new PaymentError("Reservation could not be consumed", "TEMPORARY_UNAVAILABLE", 503);
      await tx.inventoryMovement.create({ data: { productId: item.productId, orderId: order.id, delta: -item.quantity, reason: "ORDER_CONFIRMED", actor: admin } });
    }
    await tx.payment.update({ where: { orderId: order.id }, data: { status: "VERIFIED", verifiedTransactionRef: reference, verifiedAmountMmk: input.verifiedAmountMmk, verifiedByTelegramId: input.adminTelegramId, reviewedAt: new Date(), rejectionReason: null } });
    await tx.order.update({ where: { id: order.id }, data: { status: "CONFIRMED" } });
    await tx.auditEvent.create({ data: { actor: admin, action: "PAYMENT_APPROVED", entityId: order.id, metadata: { transactionReference: reference, amountMmk: input.verifiedAmountMmk } } });
    await tx.notification.create({ data: { orderId: order.id, eventKey: `payment-approved:${order.id}`, recipientKey: `telegram:${order.user.telegramUserId.toString()}` } });
    return { status: "CONFIRMED" as const, idempotent: false, alreadyProcessed: false, test: false };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 30_000, maxWait: 10_000 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      const current = await db.order.findUnique({ where: { id: input.orderId }, select: { status: true, payment: { select: { status: true } } } });
      if (current?.payment?.status === "VERIFIED") return { status: "CONFIRMED" as const, idempotent: true, alreadyProcessed: true };
      throw new PaymentError("Payment status changed; refresh and review again", "TEMPORARY_UNAVAILABLE", 503);
    }
    throw error;
  }
}

export const rejectionReasonSchema = z.enum(["INCORRECT_SCREENSHOT", "AMOUNT_MISMATCH", "TRANSACTION_NOT_FOUND", "DUPLICATE_TRANSACTION", "UNREADABLE_RECEIPT", "OTHER"]);

export async function rejectPayment(input: { orderId: string; adminTelegramId: bigint; reason: string }) {
  assertAdminTelegramId(input.adminTelegramId);
  if (!input.reason.trim() || input.reason.trim().length > 500) throw new PaymentError("Rejection reason is required", "INVALID_STATE", 400);
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: input.orderId }, include: { payment: true, user: { select: { telegramUserId: true } } } });
    if (!order || !order.payment) throw new PaymentError("Order not found", "NOT_FOUND", 404);
    if (order.status !== "PAYMENT_REVIEW" || order.payment.status !== "REVIEW") throw new PaymentError("ဤ payment ကို reject မလုပ်နိုင်ပါ", "INVALID_STATE", 409);
    await tx.payment.update({ where: { orderId: order.id }, data: { status: "REJECTED", rejectionReason: input.reason.trim(), reviewedAt: new Date(), verifiedByTelegramId: input.adminTelegramId } });
    await tx.order.update({ where: { id: order.id }, data: { status: "PAYMENT_REJECTED" } });
    await tx.auditEvent.create({ data: { actor: input.adminTelegramId.toString(), action: "PAYMENT_REJECTED", entityId: order.id, metadata: { reason: input.reason.trim() } } });
    await tx.notification.create({ data: { orderId: order.id, eventKey: `payment-rejected:${order.id}:${Date.now()}`, recipientKey: `telegram:${order.user.telegramUserId.toString()}` } });
    return { status: "PAYMENT_REJECTED" as const };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 30_000, maxWait: 10_000 });
}

export function configuredAdminRecipients() {
  return getAdminTelegramIds();
}
