import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/server/db";
import { getDeploymentEnvironment } from "@/lib/server/env";
import { getCartResponse } from "@/lib/server/cart";
import { cancelOrderAndReleaseReservations, reconcileExpiredReservationsForProducts, reconcileExpiredReservationsForUser } from "@/lib/server/reservations";
import type { CheckoutStateView, CheckoutDraftView, FulfillmentSettingsView, OrderView } from "@/features/checkout/types";
import { calculateCheckoutSubtotal, calculateDeliveryFee, isSupportedTownship } from "@/features/checkout/rules";
import type { DraftInput, OrderRequestInput } from "@/features/checkout/validation";

const ORDER_TRANSACTION_MAX_WAIT_MS = 10_000;
const ORDER_TRANSACTION_TIMEOUT_MS = 30_000;
const RETRY_DELAYS_MS = [150, 400] as const;
const ACTIVE_ORDER_STATUSES = ["PENDING_PAYMENT", "PAYMENT_REVIEW", "PAYMENT_REJECTED", "PAYMENT_EXCEPTION"] as const;

export class OrderError extends Error {
  constructor(
    message: string,
    public readonly code: "AUTH_REQUIRED" | "INVALID_CHECKOUT" | "QUOTE_CHANGED" | "ACTIVE_ORDER" | "IDEMPOTENCY_CONFLICT" | "ORDER_NOT_FOUND" | "ORDER_NOT_CANCELLABLE" | "TEMPORARY_UNAVAILABLE",
    public readonly status: 400 | 401 | 404 | 409 | 503,
  ) {
    super(message);
  }
}

function isRetryable(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && ["P1001", "P2024", "P2034"].includes(error.code);
}

async function withTransactionRetry<T>(work: () => Promise<T>) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await work();
    } catch (error) {
      if (!isRetryable(error) || attempt === 2) throw error;
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
    }
  }
  throw new Error("Order transaction failed");
}

function normalize(value: unknown) {
  return JSON.stringify(value);
}

export function createCheckoutRequestHash(input: OrderRequestInput) {
  return createHash("sha256").update(normalize({
    idempotencyKey: input.idempotencyKey,
    customerName: input.customerName.trim(),
    phone: input.phone.trim(),
    fulfillmentMethod: input.fulfillmentMethod,
    township: input.township?.trim() ?? "",
    address: input.address?.trim() ?? "",
    orderNotes: input.orderNotes?.trim() ?? "",
    quote: {
      ...input.quote,
      items: [...input.quote.items].sort((a, b) => a.productId.localeCompare(b.productId)),
    },
  })).digest("hex");
}

function settingsView(settings: {
  deliveryEnabled: boolean;
  pickupEnabled: boolean;
  supportedTownships: string[];
  deliveryFeeMmk: number | null;
  reservationMinutes: number;
  isDevelopment: boolean;
  paymentSimulationEnabled: boolean;
}): FulfillmentSettingsView {
  return {
    deliveryEnabled: settings.deliveryEnabled,
    pickupEnabled: settings.pickupEnabled,
    supportedTownships: settings.supportedTownships,
    deliveryFeeMmk: settings.deliveryFeeMmk,
    reservationMinutes: settings.reservationMinutes,
    isDevelopment: settings.isDevelopment,
    paymentSimulationEnabled: settings.paymentSimulationEnabled,
  };
}

const orderInclude = { items: { orderBy: { id: "asc" as const } } };

function toOrderView(order: {
  id: string;
  publicOrderCode: string;
  status: OrderView["status"];
  isTestOrder: boolean;
  customerName: string;
  phone: string;
  fulfillmentMethod: "DELIVERY" | "PICKUP";
  township: string | null;
  address: string | null;
  orderNotes: string | null;
  subtotalMmk: number;
  deliveryFeeMmk: number;
  totalMmk: number;
  expiresAt: Date;
  createdAt: Date;
  items: Array<{
    productId: string;
    productNameSnapshot: string;
    brandSnapshot: string;
    concentrationSnapshot: string;
    volumeMlSnapshot: number;
    imageReferenceSnapshot: string | null;
    unitPriceMmk: number;
    quantity: number;
  }>;
}): OrderView {
  return {
    id: order.id,
    publicOrderCode: order.publicOrderCode,
    status: order.status,
    isTestOrder: order.isTestOrder,
    customerName: order.customerName,
    phone: order.phone,
    fulfillmentMethod: order.fulfillmentMethod,
    township: order.township,
    address: order.address,
    orderNotes: order.orderNotes,
    subtotalMmk: order.subtotalMmk,
    deliveryFeeMmk: order.deliveryFeeMmk,
    totalMmk: order.totalMmk,
    expiresAt: order.expiresAt.toISOString(),
    createdAt: order.createdAt.toISOString(),
    items: order.items.map((item) => ({
      productId: item.productId,
      productName: item.productNameSnapshot,
      brand: item.brandSnapshot,
      concentration: item.concentrationSnapshot,
      volumeMl: item.volumeMlSnapshot,
      imageReference: item.imageReferenceSnapshot,
      unitPriceMmk: item.unitPriceMmk,
      quantity: item.quantity,
      subtotalMmk: item.unitPriceMmk * item.quantity,
    })),
  };
}

async function getUser(telegramUserId: bigint) {
  const user = await db.user.findUnique({ where: { telegramUserId } });
  if (!user) throw new OrderError("Authentication required", "AUTH_REQUIRED", 401);
  return user;
}

async function getSettings() {
  const settings = await db.shopSettings.findUnique({ where: { id: "default" } });
  if (!settings) throw new OrderError("Checkout settings are not configured", "TEMPORARY_UNAVAILABLE", 503);
  return settings;
}

function emptyDraft(): CheckoutDraftView {
  return { customerName: "", phone: "", fulfillmentMethod: null, township: "", address: "", orderNotes: "" };
}

export async function getCheckoutState(telegramUserId: bigint): Promise<CheckoutStateView> {
  const user = await getUser(telegramUserId);
  await reconcileExpiredReservationsForUser(user.id);
  const [cartResponse, settings, draft, activeOrder] = await Promise.all([
    getCartResponse(telegramUserId),
    getSettings(),
    db.checkoutDraft.findUnique({ where: { userId: user.id } }),
    db.order.findFirst({ where: { userId: user.id, status: { in: [...ACTIVE_ORDER_STATUSES] } }, include: orderInclude, orderBy: { createdAt: "desc" } }),
  ]);
  return {
    cart: cartResponse.cart,
    csrfToken: cartResponse.csrfToken,
    settings: settingsView(settings),
    draft: draft ? {
      customerName: draft.customerName ?? "",
      phone: draft.phone ?? "",
      fulfillmentMethod: draft.fulfillmentMethod,
      township: draft.township ?? "",
      address: draft.address ?? "",
      orderNotes: draft.orderNotes ?? "",
    } : emptyDraft(),
    profileName: [user.firstName, user.lastName].filter(Boolean).join(" "),
    activeOrder: activeOrder ? toOrderView(activeOrder) : null,
  };
}

export async function saveCheckoutDraft(telegramUserId: bigint, input: DraftInput) {
  const user = await getUser(telegramUserId);
  const draft = await db.checkoutDraft.upsert({
    where: { userId: user.id },
    update: {
      customerName: input.customerName?.trim() || null,
      phone: input.phone?.trim() || null,
      fulfillmentMethod: input.fulfillmentMethod ?? null,
      township: input.township?.trim() || null,
      address: input.address?.trim() || null,
      orderNotes: input.orderNotes?.trim() || null,
    },
    create: {
      userId: user.id,
      customerName: input.customerName?.trim() || null,
      phone: input.phone?.trim() || null,
      fulfillmentMethod: input.fulfillmentMethod ?? null,
      township: input.township?.trim() || null,
      address: input.address?.trim() || null,
      orderNotes: input.orderNotes?.trim() || null,
    },
  });
  return {
    customerName: draft.customerName ?? "",
    phone: draft.phone ?? "",
    fulfillmentMethod: draft.fulfillmentMethod,
    township: draft.township ?? "",
    address: draft.address ?? "",
    orderNotes: draft.orderNotes ?? "",
  } satisfies CheckoutDraftView;
}

function validateFulfillment(input: OrderRequestInput, settings: FulfillmentSettingsView) {
  const township = input.township?.trim() ?? "";
  const address = input.address?.trim() ?? "";
  try {
    calculateDeliveryFee(settings, input.fulfillmentMethod);
  } catch (error) {
    throw new OrderError(error instanceof Error ? error.message : "Fulfillment is unavailable", "INVALID_CHECKOUT", 409);
  }
  if (input.fulfillmentMethod === "DELIVERY" && (!township || !isSupportedTownship(settings, township))) {
    throw new OrderError("Please select a supported township", "INVALID_CHECKOUT", 400);
  }
  if (input.fulfillmentMethod === "DELIVERY" && address.length < 5) {
    throw new OrderError("A delivery address is required", "INVALID_CHECKOUT", 400);
  }
  return { township: input.fulfillmentMethod === "DELIVERY" ? township : null, address: input.fulfillmentMethod === "DELIVERY" ? address : null };
}

export async function createOrder(telegramUserId: bigint, input: OrderRequestInput) {
  const user = await getUser(telegramUserId);
  const requestHash = createCheckoutRequestHash(input);
  const productIds = input.quote.items.map((item) => item.productId);
  await reconcileExpiredReservationsForUser(user.id);
  await reconcileExpiredReservationsForProducts(productIds);
  try {
    return await withTransactionRetry(() => db.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({ where: { userId_checkoutIdempotencyKey: { userId: user.id, checkoutIdempotencyKey: input.idempotencyKey } }, include: orderInclude });
    if (existing) {
      if (existing.checkoutRequestHash !== requestHash) throw new OrderError("This checkout request key was already used", "IDEMPOTENCY_CONFLICT", 409);
      return toOrderView(existing);
    }
    const settings = await tx.shopSettings.findUnique({ where: { id: "default" } });
    if (!settings) throw new OrderError("Checkout settings are not configured", "TEMPORARY_UNAVAILABLE", 503);
    const deploymentEnvironment = getDeploymentEnvironment();
    if (deploymentEnvironment === "production" && (settings.isDevelopment || settings.paymentSimulationEnabled || !settings.paymentEnabled)) {
      throw new OrderError("Production checkout is not enabled", "TEMPORARY_UNAVAILABLE", 503);
    }
    const isTestOrder = deploymentEnvironment !== "production" && settings.isDevelopment && settings.paymentSimulationEnabled && !settings.paymentEnabled;
    const fulfillment = validateFulfillment(input, settingsView(settings));
    const activeOrder = await tx.order.findFirst({ where: { userId: user.id, status: { in: [...ACTIVE_ORDER_STATUSES] } }, select: { publicOrderCode: true } });
    if (activeOrder) throw new OrderError("You already have an active order", "ACTIVE_ORDER", 409);
    const cart = await tx.cart.findUnique({ where: { userId: user.id }, include: { items: { include: { product: true } } } });
    if (!cart || cart.items.length === 0) throw new OrderError("Your cart is empty", "INVALID_CHECKOUT", 409);
    const quoteByProduct = new Map(input.quote.items.map((item) => [item.productId, item]));
    if (quoteByProduct.size !== cart.items.length || cart.items.some((item) => !quoteByProduct.has(item.productId))) {
      throw new OrderError("Your cart changed. Please review it again", "QUOTE_CHANGED", 409);
    }
    for (const item of cart.items) {
      const quote = quoteByProduct.get(item.productId);
      if (!quote || quote.quantity !== item.quantity || !item.product.active || quote.priceMmk !== item.product.priceMmk) {
        throw new OrderError("Product price or availability changed", "QUOTE_CHANGED", 409);
      }
    }
    const lines = cart.items.map((item) => ({ productId: item.productId, quantity: item.quantity, priceMmk: item.product.priceMmk }));
    const subtotalMmk = calculateCheckoutSubtotal(lines);
    const deliveryFeeMmk = calculateDeliveryFee(settingsView(settings), input.fulfillmentMethod);
    const totalMmk = subtotalMmk + deliveryFeeMmk;
    if (subtotalMmk !== input.quote.subtotalMmk || deliveryFeeMmk !== input.quote.deliveryFeeMmk || totalMmk !== input.quote.totalMmk) {
      throw new OrderError("Product price or delivery fee changed", "QUOTE_CHANGED", 409);
    }
    const expiresAt = new Date(Date.now() + settings.reservationMinutes * 60_000);
    if (!isTestOrder) {
      for (const item of cart.items) {
        const reserved = await tx.$executeRaw`UPDATE "Product" SET "reserved" = "reserved" + ${item.quantity}, "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = ${item.productId} AND "active" = true AND ("onHand" - "reserved") >= ${item.quantity}`;
        if (reserved !== 1) throw new OrderError("Product stock changed. Please review your cart", "QUOTE_CHANGED", 409);
      }
    }
    const order = await tx.order.create({
      data: {
        publicOrderCode: `${isTestOrder ? "WF-TEST" : "WF"}-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${randomBytes(4).toString("hex").toUpperCase()}`,
        userId: user.id,
        isTestOrder,
        checkoutIdempotencyKey: input.idempotencyKey,
        checkoutRequestHash: requestHash,
        customerName: input.customerName.trim(),
        phone: input.phone.trim(),
        fulfillmentMethod: input.fulfillmentMethod,
        township: fulfillment.township,
        address: fulfillment.address,
        orderNotes: input.orderNotes?.trim() || null,
        subtotalMmk,
        deliveryFeeMmk,
        totalMmk,
        merchantNameSnapshot: isTestOrder ? null : settings.merchantName,
        merchantPhoneSnapshot: isTestOrder ? null : settings.merchantPhone,
        merchantQrReference: isTestOrder ? null : settings.merchantQrReference,
        expiresAt,
        items: { create: cart.items.map((item) => ({ productId: item.productId, productNameSnapshot: item.product.name, brandSnapshot: item.product.brand, concentrationSnapshot: item.product.concentration, volumeMlSnapshot: item.product.volumeMl, imageReferenceSnapshot: item.product.imageReference, unitPriceMmk: item.product.priceMmk, quantity: item.quantity })) },
        reservations: { create: isTestOrder ? [] : cart.items.map((item) => ({ productId: item.productId, quantity: item.quantity, expiresAt })) },
        payment: { create: { status: "PENDING", isTestPayment: isTestOrder } },
      },
      include: orderInclude,
    });
    await tx.cartItem.deleteMany({ where: { cartId: cart.id, OR: cart.items.map((item) => ({ productId: item.productId, quantity: item.quantity })) } });
    return toOrderView(order);
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: ORDER_TRANSACTION_MAX_WAIT_MS, timeout: ORDER_TRANSACTION_TIMEOUT_MS }));
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const existing = await db.order.findUnique({ where: { userId_checkoutIdempotencyKey: { userId: user.id, checkoutIdempotencyKey: input.idempotencyKey } }, include: orderInclude });
      if (existing?.checkoutRequestHash === requestHash) return toOrderView(existing);
      throw new OrderError("You already have an active order", "ACTIVE_ORDER", 409);
    }
    throw error;
  }
}

export async function listOrders(telegramUserId: bigint) {
  const user = await getUser(telegramUserId);
  await reconcileExpiredReservationsForUser(user.id);
  const orders = await db.order.findMany({ where: { userId: user.id }, include: orderInclude, orderBy: { createdAt: "desc" }, take: 50 });
  return orders.map(toOrderView);
}

export async function getOrder(telegramUserId: bigint, orderId: string) {
  const user = await getUser(telegramUserId);
  await reconcileExpiredReservationsForUser(user.id);
  const order = await db.order.findFirst({ where: { id: orderId, userId: user.id }, include: orderInclude });
  if (!order) throw new OrderError("Order not found", "ORDER_NOT_FOUND", 404);
  return toOrderView(order);
}

export async function cancelOrder(telegramUserId: bigint, orderId: string) {
  const user = await getUser(telegramUserId);
  try {
    return toOrderView(await cancelOrderAndReleaseReservations(orderId, user.id));
  } catch (error) {
    if (error instanceof Error && error.message === "Order not found") throw new OrderError(error.message, "ORDER_NOT_FOUND", 404);
    if (error instanceof Error && error.message === "This order has expired") throw new OrderError(error.message, "ORDER_NOT_CANCELLABLE", 409);
    if (error instanceof Error && error.message === "This order cannot be cancelled") throw new OrderError(error.message, "ORDER_NOT_CANCELLABLE", 409);
    throw error;
  }
}
