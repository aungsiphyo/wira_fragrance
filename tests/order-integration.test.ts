import { afterAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { cancelOrder, createOrder } from "@/lib/server/orders";

const run = process.env.RUN_DB_INTEGRATION === "1";
const db = new PrismaClient();

describe.skipIf(!run)("development database order flow", () => {
  it("creates idempotently, reserves, cancels and releases stock", async () => {
    const telegramUserId = BigInt(`9${Date.now()}`);
    const product = await db.product.findFirstOrThrow({ where: { active: true } });
    const settings = await db.shopSettings.findUniqueOrThrow({ where: { id: "default" }, select: { isDevelopment: true, paymentSimulationEnabled: true, paymentEnabled: true } });
    const isTestOrder = settings.isDevelopment && settings.paymentSimulationEnabled && !settings.paymentEnabled;
    const user = await db.user.create({ data: { telegramUserId, firstName: "Phase 3 Test" } });
    const cart = await db.cart.create({ data: { userId: user.id } });
    await db.cartItem.create({ data: { cartId: cart.id, productId: product.id, quantity: 1, priceAtAddMmk: product.priceMmk } });
    const input = { idempotencyKey: `phase3-${Date.now()}-123456`, customerName: "Phase 3 Test", phone: "0912345678", fulfillmentMethod: "PICKUP" as const, township: "", address: "", orderNotes: "temporary smoke test", quote: { items: [{ productId: product.id, quantity: 1, priceMmk: product.priceMmk }], subtotalMmk: product.priceMmk, deliveryFeeMmk: 0, totalMmk: product.priceMmk } };
    let orderId: string | undefined;
    try {
      const created = await createOrder(telegramUserId, input);
      orderId = created.id;
      const reserved = await db.product.findUniqueOrThrow({ where: { id: product.id }, select: { reserved: true } });
      const retry = await createOrder(telegramUserId, input);
      const cancelled = await cancelOrder(telegramUserId, created.id);
      const released = await db.product.findUniqueOrThrow({ where: { id: product.id }, select: { reserved: true } });
      expect(retry.id).toBe(created.id);
      expect(cancelled.status).toBe("CANCELLED");
      expect(reserved.reserved).toBe(product.reserved + (isTestOrder ? 0 : 1));
      expect(released.reserved).toBe(product.reserved);
    } finally {
      if (orderId) await db.order.delete({ where: { id: orderId } }).catch(() => undefined);
      await db.user.delete({ where: { id: user.id } }).catch(() => undefined);
    }
  }, 60_000);
});

afterAll(async () => { await db.$disconnect(); });
