import { describe, expect, it } from "vitest";
import { calculateCheckoutSubtotal, calculateDeliveryFee, isSupportedTownship } from "@/features/checkout/rules";
import { draftSchema, orderRequestSchema } from "@/features/checkout/validation";

const settings = { deliveryEnabled: true, pickupEnabled: true, supportedTownships: ["ရန်ကုန် (စမ်းသပ်မှု)"], deliveryFeeMmk: 3000, reservationMinutes: 30, isDevelopment: true, paymentSimulationEnabled: true };

describe("checkout business rules", () => {
  it("calculates integer subtotal and configured delivery fee", () => {
    expect(calculateCheckoutSubtotal([{ productId: "a", quantity: 2, priceMmk: 36000 }, { productId: "b", quantity: 1, priceMmk: 19000 }])).toBe(91000);
    expect(calculateDeliveryFee(settings, "DELIVERY")).toBe(3000);
    expect(calculateDeliveryFee(settings, "PICKUP")).toBe(0);
  });

  it("requires a configured township for delivery", () => {
    expect(isSupportedTownship(settings, "ရန်ကုန် (စမ်းသပ်မှု)")).toBe(true);
    expect(isSupportedTownship(settings, "မသတ်မှတ်ရသေးပါ")).toBe(false);
  });

  it("accepts an incomplete draft but rejects an invalid order", () => {
    expect(draftSchema.parse({ customerName: "", phone: "" })).toMatchObject({ customerName: "", phone: "" });
    expect(() => orderRequestSchema.parse({ idempotencyKey: "short", customerName: "A", phone: "x", fulfillmentMethod: "DELIVERY" })).toThrow();
  });
});
