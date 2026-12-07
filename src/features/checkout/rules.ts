import type { FulfillmentSettingsView } from "@/features/checkout/types";

export type CheckoutLine = { productId: string; quantity: number; priceMmk: number };

export function calculateCheckoutSubtotal(lines: CheckoutLine[]) {
  return lines.reduce((total, line) => total + line.quantity * line.priceMmk, 0);
}

export function calculateDeliveryFee(settings: FulfillmentSettingsView, method: "DELIVERY" | "PICKUP") {
  if (method === "PICKUP") {
    if (!settings.pickupEnabled) throw new Error("Store pickup is unavailable");
    return 0;
  }
  if (!settings.deliveryEnabled || settings.deliveryFeeMmk === null) throw new Error("Delivery configuration is unavailable");
  return settings.deliveryFeeMmk;
}

export function isSupportedTownship(settings: FulfillmentSettingsView, township: string) {
  return settings.supportedTownships.includes(township);
}
