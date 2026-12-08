import { afterAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { getAdminTelegramIds } from "@/lib/server/env";
import { adjustInventory } from "@/lib/server/admin-service";
import { approvePayment, submitReceipt } from "@/lib/server/payment";
import { createOrder, cancelOrder } from "@/lib/server/orders";
import { reconcileExpiredReservations } from "@/lib/server/reservations";
import { deletePrivateObject } from "@/lib/server/storage";
import { processPendingNotifications } from "@/lib/server/notifications";

const run = process.env.RUN_DB_CONCURRENCY === "1";
const db = new PrismaClient();

const inputFor = (productId: string, priceMmk: number, idempotencyKey: string) => ({
  idempotencyKey,
  customerName: "Phase 5.1 Test",
  phone: "0912345678",
  fulfillmentMethod: "PICKUP" as const,
  township: "",
  address: "",
  orderNotes: "isolated concurrency test",
  quote: { items: [{ productId, quantity: 1, priceMmk }], subtotalMmk: priceMmk, deliveryFeeMmk: 0, totalMmk: priceMmk },
});

async function cleanupOrder(orderId: string) {
  const receipts = await db.receiptAttempt.findMany({ where: { orderId }, select: { privateStorageKey: true } });
  await Promise.all(receipts.map((receipt) => receipt.privateStorageKey ? deletePrivateObject(receipt.privateStorageKey).catch(() => undefined) : undefined));
  await db.auditEvent.deleteMany({ where: { entityId: orderId } });
  await db.inventoryMovement.deleteMany({ where: { orderId } });
  await db.order.delete({ where: { id: orderId } }).catch(() => undefined);
}

async function restoreShopSettings(settings: { paymentEnabled: boolean; paymentSimulationEnabled: boolean; isDevelopment: boolean; merchantQrReference: string | null }) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await db.shopSettings.update({ where: { id: "default" }, data: settings });
      return;
    } catch (error) {
      if (attempt === 2) throw error;
      await db.$disconnect().catch(() => undefined);
      await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
    }
  }
}

async function makeFixture() {
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const product = await db.product.create({
    data: {
      slug: `phase51-${suffix}`,
      brand: "Phase 5.1",
      name: "Disposable concurrency fixture",
      concentration: "Eau de Parfum",
      description: "Temporary isolated test product",
      shortDescription: "Temporary isolated test product",
      scentProfile: "Test",
      topNotes: ["Test"],
      middleNotes: ["Test"],
      baseNotes: ["Test"],
      suitableFor: "Test",
      occasions: "Test",
      priceMmk: 1000,
      onHand: 1,
      reserved: 0,
      active: true,
      isSample: true,
    },
  });
  const users = await Promise.all([
    db.user.create({ data: { telegramUserId: BigInt(`71${Date.now()}${Math.floor(Math.random() * 1000)}`), firstName: "Phase 5.1 A" } }),
    db.user.create({ data: { telegramUserId: BigInt(`72${Date.now()}${Math.floor(Math.random() * 1000)}`), firstName: "Phase 5.1 B" } }),
  ]);
  await Promise.all(users.map(async (user) => {
    const cart = await db.cart.create({ data: { userId: user.id } });
    await db.cartItem.create({ data: { cartId: cart.id, productId: product.id, quantity: 1, priceAtAddMmk: product.priceMmk } });
  }));
  return { product, users };
}

describe.skipIf(!run)("isolated Phase 5.1 concurrency safety", () => {
  it("protects final stock, idempotency, approval, expiry, inventory and worker claims", async () => {
    const settings = await db.shopSettings.findUniqueOrThrow({ where: { id: "default" }, select: { paymentEnabled: true, paymentSimulationEnabled: true, isDevelopment: true, merchantQrReference: true } });
    const adminTelegramId = BigInt(getAdminTelegramIds()[0] ?? "0");
    if (adminTelegramId === BigInt(0)) throw new Error("An admin ID is required for the isolated concurrency test");
    const createdOrders: string[] = [];
    const createdUsers: string[] = [];
    let fixtureProductId: string | undefined;
    const originalSettings = settings;
    try {
      await db.shopSettings.update({ where: { id: "default" }, data: { paymentEnabled: false, paymentSimulationEnabled: false, isDevelopment: false, merchantQrReference: "phase51-test-merchant-reference" } });

      const fixture = await makeFixture();
      fixtureProductId = fixture.product.id;
      createdUsers.push(...fixture.users.map((user) => user.id));

      const competitors = await Promise.allSettled(fixture.users.map((user, index) => createOrder(user.telegramUserId, inputFor(fixture.product.id, fixture.product.priceMmk, `phase51-final-unit-${index}-${Date.now()}`))));
      const successfulOrders = competitors.flatMap((result) => result.status === "fulfilled" ? [result.value] : []);
      expect(successfulOrders).toHaveLength(1);
      const winningOrder = successfulOrders[0];
      if (!winningOrder) throw new Error("Final-stock fixture did not produce a winning order");
      createdOrders.push(winningOrder.id);
      const afterCompetition = await db.product.findUniqueOrThrow({ where: { id: fixture.product.id }, select: { onHand: true, reserved: true } });
      expect(afterCompetition).toEqual({ onHand: 1, reserved: 1 });
      const winnerIndex = competitors.findIndex((result) => result.status === "fulfilled");
      const winningUser = fixture.users[winnerIndex];
      if (!winningUser) throw new Error("Final-stock fixture winner is missing");
      await cancelOrder(winningUser.telegramUserId, winningOrder.id).catch(() => undefined);

      const duplicateUser = fixture.users[0];
      await db.cartItem.upsert({ where: { cartId_productId: { cartId: (await db.cart.findUniqueOrThrow({ where: { userId: duplicateUser.id } })).id, productId: fixture.product.id } }, update: { quantity: 1 }, create: { cartId: (await db.cart.findUniqueOrThrow({ where: { userId: duplicateUser.id } })).id, productId: fixture.product.id, quantity: 1, priceAtAddMmk: fixture.product.priceMmk } });
      const duplicateInput = inputFor(fixture.product.id, fixture.product.priceMmk, `phase51-duplicate-${Date.now()}`);
      const duplicateResults = await Promise.all([createOrder(fixture.users[0].telegramUserId, duplicateInput), createOrder(fixture.users[0].telegramUserId, duplicateInput)]);
      expect(duplicateResults[0].id).toBe(duplicateResults[1].id);
      createdOrders.push(duplicateResults[0].id);
      await cancelOrder(fixture.users[0].telegramUserId, duplicateResults[0].id);

      const approvalInput = inputFor(fixture.product.id, fixture.product.priceMmk, `phase51-approval-${Date.now()}`);
      const approvalOrder = await createOrder(fixture.users[1].telegramUserId, approvalInput);
      createdOrders.push(approvalOrder.id);
      await db.order.update({ where: { id: approvalOrder.id }, data: { status: "PAYMENT_REVIEW" } });
      await db.payment.update({ where: { orderId: approvalOrder.id }, data: { status: "REVIEW" } });
      const approvals = await Promise.allSettled([
        approvePayment({ orderId: approvalOrder.id, adminTelegramId, verifiedAmountMmk: approvalOrder.totalMmk, transactionReference: `PHASE51-A-${Date.now()}` }),
        approvePayment({ orderId: approvalOrder.id, adminTelegramId, verifiedAmountMmk: approvalOrder.totalMmk, transactionReference: `PHASE51-B-${Date.now()}` }),
      ]);
      expect(approvals.some((result) => result.status === "fulfilled")).toBe(true);
      const approvedState = await db.order.findUniqueOrThrow({ where: { id: approvalOrder.id }, select: { status: true, payment: { select: { status: true } } } });
      expect(approvedState).toEqual({ status: "CONFIRMED", payment: { status: "VERIFIED" } });
      const afterApproval = await db.product.findUniqueOrThrow({ where: { id: fixture.product.id }, select: { onHand: true, reserved: true } });
      expect(afterApproval).toEqual({ onHand: 0, reserved: 0 });

      await cleanupOrder(approvalOrder.id);
      createdOrders.splice(createdOrders.indexOf(approvalOrder.id), 1);
      await db.product.update({ where: { id: fixture.product.id }, data: { onHand: 1, reserved: 0 } });

      const expiryOrder = await createOrder(fixture.users[0].telegramUserId, inputFor(fixture.product.id, fixture.product.priceMmk, `phase51-expiry-${Date.now()}`));
      createdOrders.push(expiryOrder.id);
      const expiredAt = new Date(Date.now() - 60_000);
      await db.order.update({ where: { id: expiryOrder.id }, data: { expiresAt: expiredAt } });
      await db.reservation.updateMany({ where: { orderId: expiryOrder.id }, data: { expiresAt: expiredAt } });
      const expiryResults = await Promise.all([reconcileExpiredReservations(), reconcileExpiredReservations()]);
      expect(expiryResults.reduce((sum, count) => sum + count, 0)).toBe(1);
      const expiredState = await db.order.findUniqueOrThrow({ where: { id: expiryOrder.id }, select: { status: true } });
      expect(expiredState.status).toBe("EXPIRED");
      const afterExpiry = await db.product.findUniqueOrThrow({ where: { id: fixture.product.id }, select: { onHand: true, reserved: true } });
      expect(afterExpiry).toEqual({ onHand: 1, reserved: 0 });

      const receiptOrder = await createOrder(fixture.users[1].telegramUserId, inputFor(fixture.product.id, fixture.product.priceMmk, `phase51-receipt-race-${Date.now()}`));
      createdOrders.push(receiptOrder.id);
      const receiptExpiredAt = new Date(Date.now() - 60_000);
      await db.order.update({ where: { id: receiptOrder.id }, data: { expiresAt: receiptExpiredAt } });
      await db.reservation.updateMany({ where: { orderId: receiptOrder.id }, data: { expiresAt: receiptExpiredAt } });
      const receiptRace = await Promise.allSettled([
        submitReceipt({ telegramUserId: fixture.users[1].telegramUserId, orderId: receiptOrder.id, source: "MINI_APP", submissionKey: `phase51-receipt-${Date.now()}`, bytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), declaredMimeType: "image/png" }),
        reconcileExpiredReservations(),
      ]);
      expect(receiptRace.some((result) => result.status === "fulfilled")).toBe(true);
      const receiptRaceState = await db.order.findUniqueOrThrow({ where: { id: receiptOrder.id }, select: { status: true, payment: { select: { status: true } }, _count: { select: { receiptAttempts: true } } } });
      expect(receiptRaceState.status).toBe("PAYMENT_EXCEPTION");
      expect(receiptRaceState.payment?.status).toBe("EXCEPTION");
      expect(receiptRaceState._count.receiptAttempts).toBe(1);
      const afterReceiptRace = await db.product.findUniqueOrThrow({ where: { id: fixture.product.id }, select: { onHand: true, reserved: true } });
      expect(afterReceiptRace).toEqual({ onHand: 1, reserved: 0 });

      const correctionInput = inputFor(fixture.product.id, fixture.product.priceMmk, `phase51-correction-${Date.now()}`);
      const correctionResults = await Promise.allSettled([createOrder(fixture.users[0].telegramUserId, correctionInput), adjustInventory(fixture.product.id, -1, "MANUAL_ADJUSTMENT", "isolated Phase 5.1 race", adminTelegramId)]);
      const correctionOrder = correctionResults.find((result): result is PromiseFulfilledResult<Awaited<ReturnType<typeof createOrder>>> => result.status === "fulfilled")?.value;
      if (correctionOrder) {
        createdOrders.push(correctionOrder.id);
        await cancelOrder(fixture.users[0].telegramUserId, correctionOrder.id);
      }
      const afterCorrection = await db.product.findUniqueOrThrow({ where: { id: fixture.product.id }, select: { onHand: true, reserved: true } });
      expect(afterCorrection.reserved).toBeGreaterThanOrEqual(0);
      expect(afterCorrection.reserved).toBeLessThanOrEqual(afterCorrection.onHand);

      const workerNotification = await db.notification.create({ data: { eventKey: `phase51-worker-${Date.now()}`, recipientKey: "telegram:phase51", orderId: null } });
      const workerResults = await Promise.all([processPendingNotifications(1), processPendingNotifications(1)]);
      const workerState = await db.notification.findUniqueOrThrow({ where: { id: workerNotification.id }, select: { attempts: true, state: true, claimedAt: true } });
      expect(workerResults[0].claimed + workerResults[1].claimed).toBe(1);
      expect(workerState.attempts).toBe(1);
      expect(workerState.state).toBe("PENDING");
      expect(workerState.claimedAt).toBeNull();
      await db.notification.delete({ where: { id: workerNotification.id } });
    } finally {
      for (const orderId of createdOrders) await cleanupOrder(orderId);
      if (fixtureProductId) {
        await db.inventoryMovement.deleteMany({ where: { productId: fixtureProductId } });
        await db.product.delete({ where: { id: fixtureProductId } }).catch(() => undefined);
      }
      for (const userId of createdUsers) await db.user.delete({ where: { id: userId } }).catch(() => undefined);
      await restoreShopSettings(originalSettings);
    }
  }, 180_000);
});

afterAll(async () => { await db.$disconnect(); });
