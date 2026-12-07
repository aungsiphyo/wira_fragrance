import "server-only";

import { Prisma } from "@prisma/client";
import { db } from "@/lib/server/db";
import { createCsrfToken } from "@/lib/server/csrf";
import { reconcileExpiredReservationsForProducts } from "@/lib/server/reservations";
import type { CartItemView, CartResponse, CartView } from "@/features/cart/types";
import { calculateCartTotals, getAvailableStock } from "@/features/cart/rules";

const CART_TRANSACTION_TIMEOUT_MS = 20_000;
const CART_TRANSACTION_MAX_WAIT_MS = 10_000;
const CART_DATABASE_RETRY_DELAYS_MS = [250, 750] as const;

export class CartError extends Error {
  constructor(
    message: string,
    public readonly code: "AUTH_REQUIRED" | "PRODUCT_UNAVAILABLE" | "STOCK_LIMIT" | "CART_ITEM_NOT_FOUND",
    public readonly status: 401 | 404 | 409,
  ) {
    super(message);
  }
}

function isTransientDatabaseError(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return error.code === "P1001" || error.code === "P2024" || error.code === "P2034";
  }
  return error instanceof Error && /can't reach database server|timed out fetching a new connection/i.test(error.message);
}

async function waitForDatabaseRetry(attempt: number) {
  const delay = CART_DATABASE_RETRY_DELAYS_MS[attempt - 1];
  if (delay !== undefined) await new Promise((resolve) => setTimeout(resolve, delay));
}

async function withDatabaseRetry<T>(operation: () => Promise<T>) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      if (!isTransientDatabaseError(error) || attempt >= CART_DATABASE_RETRY_DELAYS_MS.length) throw error;
      await waitForDatabaseRetry(attempt + 1);
    }
  }
}

async function getUser(telegramUserId: bigint) {
  const user = await withDatabaseRetry(() => db.user.findUnique({ where: { telegramUserId } }));
  if (!user) throw new CartError("Authentication required", "AUTH_REQUIRED", 401);
  return user;
}

function toItemView(item: {
  id: string;
    productId: string;
    quantity: number;
    priceAtAddMmk: number | null;
  product: {
    slug: string;
    brand: string;
    name: string;
    concentration: string;
    imageReference: string | null;
    priceMmk: number;
    onHand: number;
    reserved: number;
    active: boolean;
    isSample: boolean;
  };
}): CartItemView {
  const stock = getAvailableStock(item.product.onHand, item.product.reserved);
  return {
    id: item.id,
    productId: item.productId,
    slug: item.product.slug,
    brand: item.product.brand,
    name: item.product.name,
    concentration: item.product.concentration,
    imageReference: item.product.imageReference,
    priceMmk: item.product.priceMmk,
    quantity: item.quantity,
    availableStock: stock,
    subtotalMmk: item.product.active && stock > 0 ? item.quantity * item.product.priceMmk : 0,
    priceChanged: item.priceAtAddMmk !== null && item.priceAtAddMmk !== item.product.priceMmk,
    isSample: item.product.isSample,
  };
}

type CartWithItems = {
  items: Array<Parameters<typeof toItemView>[0]>;
};

function toCartView(cart: CartWithItems, warnings: string[] = []): CartView {
  const items = cart.items.map(toItemView);
  const priceWarnings = items.filter((item) => item.priceChanged).map((item) => `${item.name} ၏ စျေးနှုန်း ပြောင်းလဲထားပါတယ်။ လက်ရှိစျေးနှုန်းကို အသုံးပြုထားပါတယ်။`);
  const totals = calculateCartTotals(items.map((item) => ({ quantity: item.quantity, subtotalMmk: item.subtotalMmk, isAvailable: item.subtotalMmk > 0 })));
  return {
    items,
    ...totals,
    warnings: [...warnings, ...priceWarnings],
  };
}

async function readCartRecord(userId: string) {
  return withDatabaseRetry(() => db.cart.findUnique({
    where: { userId },
    include: { items: { include: { product: true }, orderBy: { product: { brand: "asc" } } } },
  }));
}

async function reconcileCart(userId: string) {
  const initialCart = await readCartRecord(userId);
  if (initialCart && initialCart.items.length > 0) {
    await reconcileExpiredReservationsForProducts(initialCart.items.map((item) => item.productId));
  }
  const cart = initialCart && initialCart.items.length > 0 ? await readCartRecord(userId) : initialCart;
  if (!cart) return { cart: null, warnings: [] as string[] };

  const warnings: string[] = [];
  const changes: Array<(tx: Prisma.TransactionClient) => Promise<unknown>> = [];
  for (const item of cart.items) {
    const stock = getAvailableStock(item.product.onHand, item.product.reserved);
    if (!item.product.active || stock === 0) {
      changes.push((tx) => tx.cartItem.delete({ where: { id: item.id } }));
      warnings.push(`${item.product.name} ကို ရနိုင်ခြင်းမရှိတော့သဖြင့် ခြင်းထဲမှ ဖယ်ရှားပြီးပါပြီ။`);
    } else if (item.quantity > stock) {
      changes.push((tx) => tx.cartItem.update({ where: { id: item.id }, data: { quantity: stock } }));
      warnings.push(`${item.product.name} ၏ လက်ကျန်အတိုင်း အရေအတွက်ကို ပြင်ဆင်ထားပါတယ်။`);
    }
    if (item.priceAtAddMmk === null) {
      changes.push((tx) => tx.cartItem.update({ where: { id: item.id }, data: { priceAtAddMmk: item.product.priceMmk } }));
    } else if (item.priceAtAddMmk !== item.product.priceMmk) {
      warnings.push(`${item.product.name} ၏ စျေးနှုန်း ပြောင်းလဲထားပါတယ်။ လက်ရှိစျေးနှုန်းကို အသုံးပြုထားပါတယ်။`);
      changes.push((tx) => tx.cartItem.update({ where: { id: item.id }, data: { priceAtAddMmk: item.product.priceMmk } }));
    }
  }
  if (changes.length > 0) await db.$transaction(async (tx) => {
    for (const change of changes) await change(tx);
  }, { maxWait: CART_TRANSACTION_MAX_WAIT_MS, timeout: CART_TRANSACTION_TIMEOUT_MS });
  return { cart: changes.length > 0 ? await readCartRecord(userId) : cart, warnings };
}

async function getCartResponseForUser(telegramUserId: bigint, userId: string): Promise<CartResponse> {
  const result = await reconcileCart(userId);
  const cart = result.cart ? toCartView(result.cart, result.warnings) : toCartView({ items: [] }, result.warnings);
  return { ok: true, cart, csrfToken: createCsrfToken(telegramUserId) };
}

export async function getCartResponse(telegramUserId: bigint): Promise<CartResponse> {
  const user = await getUser(telegramUserId);
  return getCartResponseForUser(telegramUserId, user.id);
}

async function serializable<T>(work: () => Promise<T>) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await work();
    } catch (error) {
      if (!isTransientDatabaseError(error) || attempt === 2) throw error;
      await waitForDatabaseRetry(attempt + 1);
    }
  }
  throw new Error("Cart transaction failed");
}

async function mutateCart(telegramUserId: bigint, work: (tx: Prisma.TransactionClient, userId: string) => Promise<void>) {
  const user = await getUser(telegramUserId);
  await serializable(() => db.$transaction((tx) => work(tx, user.id), {
    isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    maxWait: CART_TRANSACTION_MAX_WAIT_MS,
    timeout: CART_TRANSACTION_TIMEOUT_MS,
  }));
  return getCartResponseForUser(telegramUserId, user.id);
}

export async function addCartItem(telegramUserId: bigint, productId: string, amount: number) {
  return mutateCart(telegramUserId, async (tx, userId) => {
    const product = await tx.product.findUnique({ where: { id: productId } });
    if (!product || !product.active) throw new CartError("Product is unavailable", "PRODUCT_UNAVAILABLE", 404);
    const stock = getAvailableStock(product.onHand, product.reserved);
    const cart = await tx.cart.upsert({ where: { userId }, update: {}, create: { userId } });
    const item = await tx.cartItem.findUnique({ where: { cartId_productId: { cartId: cart.id, productId } } });
    const quantity = (item?.quantity ?? 0) + amount;
    if (stock === 0 || quantity > stock) throw new CartError("Requested quantity exceeds available stock", "STOCK_LIMIT", 409);
    await tx.cartItem.upsert({ where: { cartId_productId: { cartId: cart.id, productId } }, update: { quantity }, create: { cartId: cart.id, productId, quantity, priceAtAddMmk: product.priceMmk } });
  });
}

export async function setCartItemQuantity(telegramUserId: bigint, productId: string, quantity: number) {
  return mutateCart(telegramUserId, async (tx, userId) => {
    const cart = await tx.cart.findUnique({ where: { userId } });
    if (!cart) throw new CartError("Cart item not found", "CART_ITEM_NOT_FOUND", 404);
    if (quantity === 0) {
      await tx.cartItem.deleteMany({ where: { cartId: cart.id, productId } });
      return;
    }
    const product = await tx.product.findUnique({ where: { id: productId } });
    if (!product || !product.active) throw new CartError("Product is unavailable", "PRODUCT_UNAVAILABLE", 404);
    const stock = getAvailableStock(product.onHand, product.reserved);
    if (quantity > stock) throw new CartError("Requested quantity exceeds available stock", "STOCK_LIMIT", 409);
    const existing = await tx.cartItem.findUnique({ where: { cartId_productId: { cartId: cart.id, productId } } });
    if (!existing) throw new CartError("Cart item not found", "CART_ITEM_NOT_FOUND", 404);
    await tx.cartItem.update({ where: { id: existing.id }, data: { quantity } });
  });
}

export async function removeCartItem(telegramUserId: bigint, productId: string) {
  return mutateCart(telegramUserId, async (tx, userId) => {
    const cart = await tx.cart.findUnique({ where: { userId } });
    if (!cart) return;
    await tx.cartItem.deleteMany({ where: { cartId: cart.id, productId } });
  });
}
