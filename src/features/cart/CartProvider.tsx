"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { CartResponse, CartView } from "@/features/cart/types";

type CartContextValue = {
  cart: CartView;
  loading: boolean;
  error: string | null;
  busyProductId: string | null;
  refresh: () => Promise<void>;
  add: (productId: string) => Promise<void>;
  setQuantity: (productId: string, quantity: number) => Promise<void>;
  remove: (productId: string) => Promise<void>;
};

const emptyCart: CartView = { items: [], totalQuantity: 0, totalMmk: 0, warnings: [] };
const CartContext = createContext<CartContextValue | null>(null);

async function requestWithTimeout(input: RequestInfo | URL, init?: RequestInit) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 25_000);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

async function responseError(response: Response) {
  const body = await response.json().catch(() => null) as { error?: string } | null;
  throw new Error(body?.error ?? "Cart update failed");
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartView>(emptyCart);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const mounted = useRef(true);
  const refreshInFlight = useRef<Promise<void> | null>(null);

  const refresh = useCallback(async () => {
    if (refreshInFlight.current) return refreshInFlight.current;
    const request = (async () => {
    setLoading(true);
    try {
      const response = await requestWithTimeout("/api/cart");
      if (response.status === 401) {
        if (mounted.current) { setCart(emptyCart); setCsrfToken(null); setError(null); }
        return;
      }
      if (!response.ok) await responseError(response);
      const body = await response.json() as CartResponse;
      if (mounted.current) { setCart(body.cart); setCsrfToken(body.csrfToken); setError(null); }
    } catch (caught) {
      if (mounted.current) setError(caught instanceof Error ? caught.message : "ချိတ်ဆက်မှု မအောင်မြင်ပါ။");
    } finally {
      if (mounted.current) setLoading(false);
    }
    })();
    refreshInFlight.current = request;
    try {
      await request;
    } finally {
      refreshInFlight.current = null;
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    const timer = window.setTimeout(() => void refresh(), 0);
    const onAuthenticated = () => void refresh();
    window.addEventListener("wira:auth-ready", onAuthenticated);
    return () => {
      mounted.current = false;
      window.clearTimeout(timer);
      window.removeEventListener("wira:auth-ready", onAuthenticated);
    };
  }, [refresh]);

  const mutate = useCallback(async (productId: string, input: RequestInit) => {
    if (!csrfToken) { setError("Telegram အကောင့်ကို အရင်စစ်ဆေးပေးပါ။"); return; }
    setBusyProductId(productId);
    setError(null);
    try {
      const response = await requestWithTimeout(`/api/cart/items/${encodeURIComponent(productId)}`, {
        ...input,
        headers: { "content-type": "application/json", "x-wira-csrf": csrfToken, ...(input.headers ?? {}) },
      });
      if (!response.ok) await responseError(response);
      const body = await response.json() as CartResponse;
      setCart(body.cart);
      setCsrfToken(body.csrfToken);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "ခြင်းပြင်ဆင်မှု မအောင်မြင်ပါ။");
      await refresh();
    } finally {
      setBusyProductId(null);
    }
  }, [csrfToken, refresh]);

  const value = useMemo<CartContextValue>(() => ({
    cart,
    loading,
    error,
    busyProductId,
    refresh,
    add: (productId) => mutate(productId, { method: "POST", body: JSON.stringify({ quantity: 1 }) }),
    setQuantity: (productId, quantity) => mutate(productId, { method: "PUT", body: JSON.stringify({ quantity }) }),
    remove: (productId) => mutate(productId, { method: "DELETE" }),
  }), [busyProductId, cart, error, loading, mutate, refresh]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider");
  return context;
}
