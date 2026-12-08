import "server-only";

import { Prisma } from "@prisma/client";
import { db } from "@/lib/server/db";

const TRANSACTION_MAX_WAIT_MS = 10_000;
const TRANSACTION_TIMEOUT_MS = 30_000;
const RETRY_DELAYS_MS = [150, 400] as const;

export const RESERVATION_ACTIVE_ORDER_STATUSES = ["PENDING_PAYMENT", "PAYMENT_REJECTED"] as const;
export const DEFAULT_RESERVATION_RECONCILIATION_LIMIT = 25;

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
  throw new Error("Reservation transaction failed");
}

async function releaseReservationsForOrder(tx: Prisma.TransactionClient, orderId: string) {
  const reservations = await tx.reservation.findMany({ where: { orderId, state: "ACTIVE" }, select: { id: true, productId: true, quantity: true } });
  for (const reservation of reservations) {
    const claimed = await tx.reservation.updateMany({ where: { id: reservation.id, state: "ACTIVE" }, data: { state: "RELEASED" } });
    if (claimed.count !== 1) continue;
    const released = await tx.product.updateMany({ where: { id: reservation.productId, reserved: { gte: reservation.quantity } }, data: { reserved: { decrement: reservation.quantity } } });
    if (released.count !== 1) throw new Error("Reservation release would make stock negative");
  }
}

export async function reconcileExpiredReservations(limit = DEFAULT_RESERVATION_RECONCILIATION_LIMIT, now = new Date()) {
  const batchSize = Math.min(Math.max(Math.trunc(limit), 1), 100);
  return withTransactionRetry(() => db.$transaction(async (tx) => {
    const orders = await tx.order.findMany({
      where: {
        status: { in: [...RESERVATION_ACTIVE_ORDER_STATUSES] },
        expiresAt: { lt: now },
        reservations: { some: { state: "ACTIVE", expiresAt: { lt: now } } },
      },
      select: { id: true },
      orderBy: { expiresAt: "asc" },
      take: batchSize,
    });
    for (const order of orders) {
      await releaseReservationsForOrder(tx, order.id);
      await tx.order.updateMany({ where: { id: order.id, status: { in: [...RESERVATION_ACTIVE_ORDER_STATUSES] } }, data: { status: "EXPIRED" } });
    }
    return orders.length;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: TRANSACTION_MAX_WAIT_MS, timeout: TRANSACTION_TIMEOUT_MS }));
}

export async function reconcileExpiredReservationsForUser(userId: string, now = new Date()) {
  return withTransactionRetry(() => db.$transaction(async (tx) => {
    const orders = await tx.order.findMany({
      where: { userId, status: { in: [...RESERVATION_ACTIVE_ORDER_STATUSES] }, expiresAt: { lt: now } },
      select: { id: true },
    });
    for (const order of orders) {
      await releaseReservationsForOrder(tx, order.id);
      await tx.order.updateMany({ where: { id: order.id, status: { in: [...RESERVATION_ACTIVE_ORDER_STATUSES] } }, data: { status: "EXPIRED" } });
    }
    return orders.length;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: TRANSACTION_MAX_WAIT_MS, timeout: TRANSACTION_TIMEOUT_MS }));
}

export async function reconcileExpiredReservationsForProducts(productIds: string[], now = new Date()) {
  if (productIds.length === 0) return 0;
  return withTransactionRetry(() => db.$transaction(async (tx) => {
    const reservations = await tx.reservation.findMany({
      where: { productId: { in: productIds }, state: "ACTIVE", expiresAt: { lt: now }, order: { status: { in: [...RESERVATION_ACTIVE_ORDER_STATUSES] } } },
      select: { orderId: true },
      distinct: ["orderId"],
    });
    for (const reservation of reservations) {
      await releaseReservationsForOrder(tx, reservation.orderId);
      await tx.order.updateMany({ where: { id: reservation.orderId, status: { in: [...RESERVATION_ACTIVE_ORDER_STATUSES] } }, data: { status: "EXPIRED" } });
    }
    return reservations.length;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: TRANSACTION_MAX_WAIT_MS, timeout: TRANSACTION_TIMEOUT_MS }));
}

export async function cancelOrderAndReleaseReservations(orderId: string, userId: string) {
  return withTransactionRetry(() => db.$transaction(async (tx) => {
    const order = await tx.order.findFirst({ where: { id: orderId, userId } });
    if (!order) throw new Error("Order not found");
    if (!["PENDING_PAYMENT", "PAYMENT_REJECTED"].includes(order.status)) throw new Error("This order cannot be cancelled");
    if (order.expiresAt <= new Date()) {
      await releaseReservationsForOrder(tx, order.id);
      await tx.order.update({ where: { id: order.id }, data: { status: "EXPIRED" } });
      throw new Error("This order has expired");
    }
    await releaseReservationsForOrder(tx, order.id);
    return tx.order.update({ where: { id: order.id }, data: { status: "CANCELLED" }, include: { items: true } });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: TRANSACTION_MAX_WAIT_MS, timeout: TRANSACTION_TIMEOUT_MS }));
}
