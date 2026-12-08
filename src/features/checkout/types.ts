import type { CartView } from "@/features/cart/types";

export type FulfillmentSettingsView = {
  deliveryEnabled: boolean;
  pickupEnabled: boolean;
  supportedTownships: string[];
  deliveryFeeMmk: number | null;
  reservationMinutes: number;
  isDevelopment: boolean;
  paymentSimulationEnabled: boolean;
};

export type CheckoutDraftView = {
  customerName: string;
  phone: string;
  fulfillmentMethod: "DELIVERY" | "PICKUP" | null;
  township: string;
  address: string;
  orderNotes: string;
};

export type OrderStatus = "PENDING_PAYMENT" | "PAYMENT_REVIEW" | "PAYMENT_REJECTED" | "PAYMENT_EXCEPTION" | "CONFIRMED" | "PREPARING" | "SHIPPED" | "READY_FOR_PICKUP" | "COMPLETED" | "EXPIRED" | "CANCELLED";

export type OrderItemView = {
  productId: string;
  productName: string;
  brand: string;
  concentration: string;
  volumeMl: number;
  imageReference: string | null;
  unitPriceMmk: number;
  quantity: number;
  subtotalMmk: number;
};

export type OrderView = {
  id: string;
  publicOrderCode: string;
  status: OrderStatus;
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
  expiresAt: string;
  createdAt: string;
  items: OrderItemView[];
};

export type CheckoutStateView = {
  cart: CartView;
  csrfToken: string;
  settings: FulfillmentSettingsView;
  draft: CheckoutDraftView;
  profileName: string;
  activeOrder: OrderView | null;
};
