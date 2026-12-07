"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCart } from "@/features/cart/CartProvider";

const money = new Intl.NumberFormat("en-US");

export function StickyCartBanner() {
  const pathname = usePathname();
  const { cart } = useCart();
  if (pathname === "/cart" || cart.totalQuantity === 0) return null;
  return <div className="fixed inset-x-0 bottom-0 z-30 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"><div className="mx-auto flex w-full max-w-md items-center gap-3 rounded-lg bg-neutral-900 p-3 text-white shadow-lg"><ShoppingBag className="size-5 shrink-0" aria-hidden="true" /><div className="min-w-0 flex-1"><p className="text-sm font-medium">ရွေးချယ်ထားသော {cart.totalQuantity} ဘူး</p><p className="text-xs text-neutral-300">{money.format(cart.totalMmk)} ကျပ်</p></div><Link href="/cart" className="flex min-h-11 items-center rounded-md bg-primary px-3 text-sm font-medium">ခြင်းကြည့်မည်</Link></div></div>;
}
