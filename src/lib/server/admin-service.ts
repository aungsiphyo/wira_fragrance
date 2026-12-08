import "server-only";

import { Prisma, type OrderStatus } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/server/db";
import { getDeploymentEnvironment } from "@/lib/server/env";

const yangonOffsetMs = (6 * 60 + 30) * 60_000;

function startOfYangonDay() {
  const local = new Date(Date.now() + yangonOffsetMs);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - yangonOffsetMs);
}

export async function getAdminDashboard() {
  const start = startOfYangonDay();
  const [verified, orderCount, pendingReviews, fulfillment, lowStock, failedNotifications, settings] = await Promise.all([
    db.payment.findMany({ where: { status: "VERIFIED", reviewedAt: { gte: start }, order: { isTestOrder: false } }, select: { order: { select: { totalMmk: true, isTestOrder: true } } } }),
    db.order.count({ where: { createdAt: { gte: start } } }),
    db.order.count({ where: { status: { in: ["PAYMENT_REVIEW", "PAYMENT_EXCEPTION"] } } }),
    db.order.count({ where: { status: { in: ["CONFIRMED", "PREPARING", "SHIPPED", "READY_FOR_PICKUP"] } } }),
    db.product.findMany({ where: { active: true }, select: { id: true, brand: true, name: true, onHand: true, reserved: true }, orderBy: { onHand: "asc" } }),
    db.notification.count({ where: { state: "FAILED" } }),
    db.shopSettings.findUnique({ where: { id: "default" } }),
  ]);
  const threshold = settings?.lowStockThreshold ?? 2;
  return { revenueMmk: verified.reduce((sum, row) => sum + (row.order.isTestOrder ? 0 : row.order.totalMmk), 0), orderCount, pendingReviews, fulfillment, lowStock: lowStock.filter((item) => item.onHand - item.reserved <= threshold), failedNotifications, reportingTimezone: "Asia/Yangon" };
}

export async function listAdminOrders(status?: string, cursor?: string) {
  const validStatus = status && Object.values({ PENDING_PAYMENT: true, PAYMENT_REVIEW: true, PAYMENT_REJECTED: true, PAYMENT_EXCEPTION: true, CONFIRMED: true, PREPARING: true, SHIPPED: true, READY_FOR_PICKUP: true, COMPLETED: true, EXPIRED: true, CANCELLED: true }).includes(status as never) ? status as OrderStatus : undefined;
  const orders = await db.order.findMany({ where: { ...(validStatus ? { status: validStatus } : {}), ...(cursor ? { id: { lt: cursor } } : {}) }, include: { user: { select: { telegramUserId: true, firstName: true, lastName: true, username: true } }, payment: true, items: { orderBy: { id: "asc" } }, receiptAttempts: { select: { id: true, source: true, mimeType: true, sizeBytes: true, createdAt: true }, orderBy: { createdAt: "desc" } } }, orderBy: { createdAt: "desc" }, take: 25 });
  return { orders: orders.map((order) => ({ ...order, user: { ...order.user, telegramUserId: order.user.telegramUserId.toString() }, payment: order.payment ? { ...order.payment, verifiedByTelegramId: order.payment.verifiedByTelegramId?.toString() ?? null } : null })), nextCursor: orders.length === 25 ? orders.at(-1)?.id ?? null : null };
}

export async function getAdminOrder(orderId: string) {
  const order = await db.order.findUnique({ where: { id: orderId }, include: { user: { select: { telegramUserId: true, firstName: true, lastName: true, username: true } }, payment: true, items: { orderBy: { id: "asc" } }, receiptAttempts: { select: { id: true, source: true, mimeType: true, sizeBytes: true, sha256: true, createdAt: true }, orderBy: { createdAt: "desc" } }, inventoryMovements: true } });
  if (!order) throw new Error("Order not found");
  return { ...order, user: { ...order.user, telegramUserId: order.user.telegramUserId.toString() }, payment: order.payment ? { ...order.payment, verifiedByTelegramId: order.payment.verifiedByTelegramId?.toString() ?? null } : null };
}

export async function listAdminNotifications() {
  return db.notification.findMany({ where: { state: "FAILED" }, include: { order: { select: { publicOrderCode: true } } }, orderBy: { updatedAt: "desc" }, take: 50 });
}

export const settingsInputSchema = z.object({
  merchantName: z.string().trim().max(120).nullable(),
  merchantPhone: z.string().trim().max(40).nullable(),
  merchantQrReference: z.string().trim().max(300).nullable(),
  paymentEnabled: z.boolean(),
  paymentInstructions: z.string().trim().max(2000).nullable(),
  deliveryEnabled: z.boolean(),
  pickupEnabled: z.boolean(),
  supportedTownships: z.array(z.string().trim().min(1).max(100)).max(50),
  deliveryFeeMmk: z.number().int().min(0).nullable(),
  reservationMinutes: z.number().int().min(5).max(1440),
  supportContact: z.string().trim().max(200).nullable(),
  lowStockThreshold: z.number().int().min(0).max(1000),
  paymentSimulationEnabled: z.boolean().default(false),
});

export async function getAdminSettings() {
  return db.shopSettings.findUnique({ where: { id: "default" } });
}

export async function updateAdminSettings(input: unknown, adminTelegramId: bigint) {
  const parsed = settingsInputSchema.parse(input);
  const current = await db.shopSettings.findUnique({ where: { id: "default" }, select: { isDevelopment: true } });
  const deploymentEnvironment = getDeploymentEnvironment();
  const isProduction = deploymentEnvironment === "production";
  assertPaymentModeSafe(parsed.paymentEnabled, parsed.paymentSimulationEnabled, current?.isDevelopment ?? !isProduction, deploymentEnvironment);
  assertPaymentSettingsComplete(parsed);
  return db.shopSettings.upsert({ where: { id: "default" }, update: parsed, create: { id: "default", ...parsed, isDevelopment: !isProduction } }).then(async (settings) => {
    await db.auditEvent.create({ data: { actor: adminTelegramId.toString(), action: "SHOP_SETTINGS_UPDATED", entityId: settings.id, metadata: { paymentEnabled: settings.paymentEnabled, deliveryEnabled: settings.deliveryEnabled, pickupEnabled: settings.pickupEnabled } } });
    return settings;
  });
}

export function assertPaymentModeSafe(paymentEnabled: boolean, paymentSimulationEnabled: boolean, isDevelopment: boolean, deploymentEnvironment: "development" | "staging" | "production" = "development") {
  if (deploymentEnvironment === "production" && paymentSimulationEnabled) throw new Error("Payment simulation is unavailable in production");
  if (deploymentEnvironment === "production" && isDevelopment) throw new Error("Production settings cannot be marked as development");
  if (paymentSimulationEnabled && !isDevelopment) throw new Error("Payment simulation is available only in development");
  if (paymentSimulationEnabled && paymentEnabled) throw new Error("Payment simulation and live payment cannot be enabled together");
}

export function assertPaymentSettingsComplete(settings: z.infer<typeof settingsInputSchema>) {
  if (settings.paymentEnabled && (!settings.merchantName || !settings.merchantPhone || !settings.merchantQrReference)) throw new Error("Payment settings require merchant name, phone and QR");
}

export const productInputSchema = z.object({
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/),
  brand: z.string().trim().min(1).max(100),
  displayBrand: z.string().trim().max(100).nullable().optional().default(null),
  name: z.string().trim().min(1).max(120),
  concentration: z.string().trim().min(1).max(120),
  shortDescription: z.string().trim().max(1000).default(""),
  description: z.string().trim().max(10000).default(""),
  scentProfile: z.string().trim().max(500).default(""),
  topNotes: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
  middleNotes: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
  baseNotes: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
  suitableFor: z.string().trim().max(1000).default(""),
  occasions: z.string().trim().max(1000).default(""),
  recommendedWeather: z.string().trim().max(500).default(""),
  priceMmk: z.number().int().positive(),
  active: z.boolean().default(false),
});

export async function listAdminProducts() { return db.product.findMany({ orderBy: [{ active: "desc" }, { brand: "asc" }, { name: "asc" }] }); }

export async function createAdminProduct(input: unknown, adminTelegramId: bigint) {
  const data = productInputSchema.parse(input);
  const product = await db.product.create({ data: { ...data, active: false, volumeMl: 10, scentProfile: data.scentProfile, isSample: false, onHand: 0, reserved: 0 } });
  await db.auditEvent.create({ data: { actor: adminTelegramId.toString(), action: "PRODUCT_CREATED", entityId: product.id } });
  return product;
}

export async function updateAdminProduct(id: string, input: unknown, adminTelegramId: bigint) {
  const data = productInputSchema.parse(input);
  const product = await db.product.update({ where: { id }, data: { ...data, volumeMl: 10, isSample: false } });
  await db.auditEvent.create({ data: { actor: adminTelegramId.toString(), action: "PRODUCT_UPDATED", entityId: id, metadata: { priceMmk: data.priceMmk, active: data.active } } });
  return product;
}

export async function adjustInventory(id: string, delta: number, reason: "RESTOCK" | "MANUAL_ADJUSTMENT", note: string, adminTelegramId: bigint) {
  if (!Number.isInteger(delta) || delta === 0 || !note.trim()) throw new Error("Inventory change and reason are required");
  return db.$transaction(async (tx) => {
    const product = await tx.product.findUnique({ where: { id }, select: { onHand: true, reserved: true } });
    if (!product) throw new Error("Product not found");
    if (product.onHand + delta < product.reserved) throw new Error("Stock cannot be lower than reserved stock");
    const updated = await tx.product.updateMany({ where: { id, onHand: { gte: Math.max(0, -delta) } }, data: { onHand: { increment: delta } } });
    if (updated.count !== 1) throw new Error("Inventory changed; retry");
    await tx.inventoryMovement.create({ data: { productId: id, delta, reason, actor: adminTelegramId.toString() } });
    await tx.auditEvent.create({ data: { actor: adminTelegramId.toString(), action: "INVENTORY_ADJUSTED", entityId: id, metadata: { delta, reason, note } } });
    return tx.product.findUnique({ where: { id } });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 30_000, maxWait: 10_000 });
}

export async function listInventoryMovements(productId: string) {
  return db.inventoryMovement.findMany({ where: { productId }, orderBy: { createdAt: "desc" }, take: 100 });
}

const fulfillmentTransitions: Record<string, string[]> = { CONFIRMED: ["PREPARING"], PREPARING: ["SHIPPED", "READY_FOR_PICKUP"], SHIPPED: ["COMPLETED"], READY_FOR_PICKUP: ["COMPLETED"] };

export async function transitionFulfillment(orderId: string, nextStatus: string, note: string | null, adminTelegramId: bigint) {
  if (!Object.values({ PREPARING: true, SHIPPED: true, READY_FOR_PICKUP: true, COMPLETED: true }).includes(nextStatus as never)) throw new Error("Invalid fulfillment status");
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { user: { select: { telegramUserId: true } } } });
    if (!order || !fulfillmentTransitions[order.status]?.includes(nextStatus)) throw new Error("Invalid fulfillment transition");
    const updated = await tx.order.update({ where: { id: orderId }, data: { status: nextStatus as OrderStatus, fulfillmentNote: note?.trim() || null } });
    await tx.auditEvent.create({ data: { actor: adminTelegramId.toString(), action: "FULFILLMENT_UPDATED", entityId: orderId, metadata: { from: order.status, to: nextStatus, note: note?.trim() || null } } });
    await tx.notification.create({ data: { orderId, eventKey: `fulfillment:${orderId}:${nextStatus}`, recipientKey: `telegram:${order.user.telegramUserId.toString()}` } });
    return updated;
  });
}
