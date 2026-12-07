"use client";

import Link from "next/link";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import type { CatalogProduct } from "@/features/catalog/types";
import { useCart } from "@/features/cart/CartProvider";
import { ProductImage } from "@/features/catalog/ProductImage";

const money = new Intl.NumberFormat("en-US");
function formatMmk(amount: number) { return `${money.format(amount)} ကျပ်`; }

export function ProductCard({ product }: { product: CatalogProduct }) {
  const { cart, add, setQuantity, busyProductId } = useCart();
  const item = cart.items.find((entry) => entry.productId === product.id);
  const busy = busyProductId === product.id;
  const soldOut = product.availableStock <= 0;
  return (
    <article className="overflow-hidden rounded-lg border border-border bg-surface">
      <Link href={`/products/${product.slug}`} className="block">
        <ProductImage src={product.imageReference} alt={`${product.brand} ${product.name}`} />
        <div className="px-3 pt-3">
          <p className="text-xs font-medium text-muted-foreground">{product.displayBrand ?? product.brand}</p>
          <h2 className="mt-1 line-clamp-2 min-h-10 text-sm font-semibold leading-5">{product.name}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{product.concentration} · {product.volumeMl} ml</p>
        </div>
      </Link>
      <div className="px-3 pb-3 pt-3">
        <p className="text-sm font-semibold tabular-nums">{formatMmk(product.priceMmk)}</p>
        <p className={`mt-1 text-xs ${soldOut ? "text-destructive" : "text-muted-foreground"}`}>{soldOut ? "ပစ္စည်းကုန်နေပါသည်" : `လက်ကျန် ${product.availableStock} ဘူး`}</p>
        {item ? (
          <div className="mt-3 flex h-11 items-center justify-between rounded-md border border-primary bg-accent-subtle" aria-label={`${product.name} အရေအတွက်`}>
            <button type="button" className="flex size-11 items-center justify-center text-primary" disabled={busy} onClick={() => void setQuantity(product.id, item.quantity - 1)} aria-label="အရေအတွက်လျှော့မည်"><Minus className="size-4" aria-hidden="true" /></button>
            <span className="text-sm font-semibold tabular-nums">{item.quantity}</span>
            <button type="button" className="flex size-11 items-center justify-center text-primary disabled:opacity-40" disabled={busy || item.quantity >= product.availableStock} onClick={() => void setQuantity(product.id, item.quantity + 1)} aria-label="အရေအတွက်တိုးမည်"><Plus className="size-4" aria-hidden="true" /></button>
          </div>
        ) : (
          <button type="button" className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-primary px-3 text-sm font-medium text-primary disabled:cursor-not-allowed disabled:border-border disabled:text-muted-foreground" disabled={soldOut || busy} onClick={() => void add(product.id)}><ShoppingBag className="size-4" aria-hidden="true" />{soldOut ? "ပစ္စည်းကုန်နေပါသည်" : "ခြင်းထဲထည့်မည်"}</button>
        )}
      </div>
    </article>
  );
}
