import { describe, expect, it } from "vitest";
import { createCheckoutRequestHash } from "@/lib/server/orders";

const base = { idempotencyKey: "checkout-key-123456", customerName: "Wira Customer", phone: "0912345678", fulfillmentMethod: "PICKUP" as const, township: "", address: "", orderNotes: "", quote: { items: [{ productId: "b", quantity: 1, priceMmk: 1000 }, { productId: "a", quantity: 2, priceMmk: 2000 }], subtotalMmk: 5000, deliveryFeeMmk: 0, totalMmk: 5000 } };

describe("checkout idempotency", () => {
  it("is stable when quote lines arrive in a different order", () => {
    const reordered = { ...base, quote: { ...base.quote, items: [...base.quote.items].reverse() } };
    expect(createCheckoutRequestHash(base)).toBe(createCheckoutRequestHash(reordered));
  });

  it("changes when customer or money inputs change", () => {
    expect(createCheckoutRequestHash(base)).not.toBe(createCheckoutRequestHash({ ...base, phone: "0999999999" }));
    expect(createCheckoutRequestHash(base)).not.toBe(createCheckoutRequestHash({ ...base, quote: { ...base.quote, totalMmk: 6000 } }));
  });
});
