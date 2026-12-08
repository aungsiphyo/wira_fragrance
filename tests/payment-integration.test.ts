import { afterAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { createOrder } from "@/lib/server/orders";
import { approvePayment, submitReceipt } from "@/lib/server/payment";
import { deletePrivateObject } from "@/lib/server/storage";
import { getAdminTelegramIds } from "@/lib/server/env";

const run = process.env.RUN_DB_INTEGRATION === "1";
const db = new PrismaClient();

describe.skipIf(!run)("development payment simulation", () => {
  it("accepts a test receipt and approves it without changing inventory", async () => {
    const telegramUserId = BigInt(`88${Date.now()}`);
    const adminTelegramId = BigInt(getAdminTelegramIds()[0] ?? "0");
    if (adminTelegramId === BigInt(0)) throw new Error("An admin ID is required for the integration test");
    const product = await db.product.findFirstOrThrow({ where: { active: true, onHand: { gt: 0 } } });
    const user = await db.user.create({ data: { telegramUserId, firstName: "Payment Simulation Test" } });
    const cart = await db.cart.create({ data: { userId: user.id } });
    await db.cartItem.create({ data: { cartId: cart.id, productId: product.id, quantity: 1, priceAtAddMmk: product.priceMmk } });
    const before = await db.product.findUniqueOrThrow({ where: { id: product.id }, select: { onHand: true, reserved: true } });
    let orderId: string | undefined;
    let storageKey: string | null = null;
    try {
      const order = await createOrder(telegramUserId, { idempotencyKey: `payment-simulation-${Date.now()}`, customerName: "Payment Simulation Test", phone: "0912345678", fulfillmentMethod: "PICKUP", township: "", address: "", orderNotes: "development simulation", quote: { items: [{ productId: product.id, quantity: 1, priceMmk: product.priceMmk }], subtotalMmk: product.priceMmk, deliveryFeeMmk: 0, totalMmk: product.priceMmk } });
      orderId = order.id;
      expect(order.publicOrderCode).toContain("WF-TEST-");
      const afterCreate = await db.product.findUniqueOrThrow({ where: { id: product.id }, select: { onHand: true, reserved: true } });
      expect(afterCreate).toEqual(before);

      const receipt = await submitReceipt({ telegramUserId, orderId, source: "MINI_APP", submissionKey: `simulation-receipt-${Date.now()}`, bytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), declaredMimeType: "image/png" });
      storageKey = (await db.receiptAttempt.findUniqueOrThrow({ where: { id: receipt.receiptId }, select: { privateStorageKey: true } })).privateStorageKey;
      expect(receipt.status).toBe("PAYMENT_REVIEW");

      const approved = await approvePayment({ orderId, adminTelegramId, verifiedAmountMmk: order.totalMmk, transactionReference: `TEST-${Date.now()}` });
      const repeated = await approvePayment({ orderId, adminTelegramId, verifiedAmountMmk: order.totalMmk, transactionReference: "STALE-TEST-REFERENCE" });
      expect(approved).toMatchObject({ status: "CONFIRMED", test: true });
      expect(repeated).toMatchObject({ status: "CONFIRMED", idempotent: true, alreadyProcessed: true });
      const afterApproval = await db.product.findUniqueOrThrow({ where: { id: product.id }, select: { onHand: true, reserved: true } });
      expect(afterApproval).toEqual(before);
    } finally {
      if (storageKey) await deletePrivateObject(storageKey).catch(() => undefined);
      if (orderId) await db.order.delete({ where: { id: orderId } }).catch(() => undefined);
      await db.user.delete({ where: { id: user.id } }).catch(() => undefined);
    }
  }, 90_000);
});

afterAll(async () => { await db.$disconnect(); });
