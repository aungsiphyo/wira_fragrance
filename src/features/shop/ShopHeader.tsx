"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/features/cart/CartProvider";

export function ShopHeader() {
  const { cart } = useCart();
  return (
    <header className="flex items-center justify-between border-b border-border pb-3 pt-1">
      <Link href="/" className="flex min-h-11 items-center gap-2" aria-label="Wira Fragrance home">
        <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-muted-foreground">Wira</span>
        <span className="text-lg font-semibold tracking-tight">Fragrance</span>
      </Link>
      <Link href="/cart" className="relative flex size-11 items-center justify-center rounded-full border border-border bg-surface" aria-label={`ခြင်းကြည့်မည်၊ ${cart.totalQuantity} ဘူး`}>
        <ShoppingBag className="size-5" aria-hidden="true" />
        {cart.totalQuantity > 0 && <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-semibold text-primary-foreground">{cart.totalQuantity}</span>}
      </Link>
    </header>
  );
}
