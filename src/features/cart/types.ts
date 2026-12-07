export type CartItemView = {
  id: string;
  productId: string;
  slug: string;
  brand: string;
  name: string;
  concentration: string;
  imageReference: string | null;
  priceMmk: number;
  quantity: number;
  availableStock: number;
  subtotalMmk: number;
  priceChanged: boolean;
  isSample: boolean;
};

export type CartView = {
  items: CartItemView[];
  totalQuantity: number;
  totalMmk: number;
  warnings: string[];
};

export type CartResponse = {
  ok: true;
  cart: CartView;
  csrfToken: string;
};
