import { describe, expect, it } from "vitest";
import { normalizeTransactionReference, PaymentError, validateReceiptImage } from "@/lib/server/payment";
import { assertPaymentModeSafe, assertPaymentSettingsComplete, productInputSchema, settingsInputSchema } from "@/lib/server/admin-service";

describe("payment safety rules", () => {
  it("accepts supported image signatures and rejects extension-only content", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0x00]);
    expect(validateReceiptImage(jpeg, "image/jpeg").mimeType).toBe("image/jpeg");
    expect(() => validateReceiptImage(new Uint8Array([0x00, 0x01]), "image/jpeg")).toThrow(PaymentError);
  });

  it("rejects oversized receipt bytes", () => {
    expect(() => validateReceiptImage(new Uint8Array(5_000_001), "image/jpeg")).toThrowError("5 MB");
  });

  it("normalizes transaction references and rejects unsafe values", () => {
    expect(normalizeTransactionReference(" kbz 1234 ")).toBe("KBZ-1234");
    expect(() => normalizeTransactionReference("x")).toThrow(PaymentError);
    expect(() => normalizeTransactionReference("<script>")) .toThrow(PaymentError);
  });

  it("requires complete merchant settings before enabling payment", () => {
    const settings = settingsInputSchema.parse({ merchantName: null, merchantPhone: null, merchantQrReference: null, paymentEnabled: true, paymentInstructions: null, deliveryEnabled: true, pickupEnabled: true, supportedTownships: [], deliveryFeeMmk: 0, reservationMinutes: 30, supportContact: null, lowStockThreshold: 2 });
    expect(() => assertPaymentSettingsComplete(settings)).toThrow("merchant name");
  });

  it("keeps simulation payment development-only and mutually exclusive with live payment", () => {
    expect(() => assertPaymentModeSafe(true, true, true)).toThrow("cannot be enabled together");
    expect(() => assertPaymentModeSafe(false, true, false)).toThrow("only in development");
    expect(() => assertPaymentModeSafe(false, true, true)).not.toThrow();
    expect(() => assertPaymentModeSafe(false, true, true, "production")).toThrow("unavailable in production");
    expect(() => assertPaymentModeSafe(false, false, true, "production")).toThrow("marked as development");
  });

  it("allows an admin to start a product as an inactive draft with default metadata", () => {
    const product = productInputSchema.parse({ slug: "demo-product", brand: "Demo", name: "Demo", concentration: "Eau de Parfum", priceMmk: 1000 });
    expect(product).toMatchObject({ active: false, displayBrand: null, topNotes: [], middleNotes: [], baseNotes: [] });
  });
});
