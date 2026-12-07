"use client";

import Link from "next/link";
import { ArrowLeft, Minus, Plus, ShoppingBag } from "lucide-react";
import type { CatalogProduct } from "@/features/catalog/types";
import { ProductImage } from "@/features/catalog/ProductImage";
import { useCart } from "@/features/cart/CartProvider";

const money = new Intl.NumberFormat("en-US");
function formatMmk(amount: number) { return `${money.format(amount)} ကျပ်`; }

function NoteGroup({ label, notes }: { label: string; notes: string[] }) {
  if (notes.length === 0) return null;
  return <div><dt className="text-xs font-medium text-muted-foreground">{label}</dt><dd className="mt-1 text-sm leading-7">{notes.join(" · ")}</dd></div>;
}

function TagList({ values }: { values: string[] }) {
  return <div className="flex flex-wrap gap-2">{values.map((value) => <span key={value} className="rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted-foreground">{value}</span>)}</div>;
}

function splitValues(value: string | null | undefined, separator: string) {
  return (value ?? "").split(separator).map((entry) => entry.trim()).filter(Boolean);
}

function Paragraphs({ value }: { value: string }) {
  return <div className="space-y-3">{(value ?? "").split("\n\n").filter(Boolean).map((paragraph) => <p key={paragraph} className="text-sm leading-8 text-muted-foreground">{paragraph}</p>)}</div>;
}

function Action({ product, item, busy, onAdd, onSetQuantity }: { product: CatalogProduct; item: { quantity: number } | undefined; busy: boolean; onAdd: () => void; onSetQuantity: (quantity: number) => void }) {
  const soldOut = product.availableStock <= 0;
  if (item) return <div className="flex min-h-12 items-center justify-between rounded-md border border-primary bg-accent-subtle"><button type="button" className="flex size-12 items-center justify-center text-primary" disabled={busy} onClick={() => onSetQuantity(item.quantity - 1)} aria-label="အရေအတွက်လျှော့မည်"><Minus className="size-4" aria-hidden="true" /></button><span className="text-sm font-semibold">ရွေးချယ်ထားသည် · {item.quantity}</span><button type="button" className="flex size-12 items-center justify-center text-primary disabled:opacity-40" disabled={busy || item.quantity >= product.availableStock} onClick={() => onSetQuantity(item.quantity + 1)} aria-label="အရေအတွက်တိုးမည်"><Plus className="size-4" aria-hidden="true" /></button></div>;
  return <button type="button" className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md border border-primary px-4 text-sm font-medium text-primary disabled:cursor-not-allowed disabled:border-border disabled:text-muted-foreground" disabled={soldOut || busy} onClick={onAdd}><ShoppingBag className="size-4" aria-hidden="true" />{soldOut ? "ပစ္စည်းကုန်နေပါသည်" : "ခြင်းထဲထည့်မည်"}</button>;
}

export function ProductDetail({ product }: { product: CatalogProduct }) {
  const { cart, add, setQuantity, busyProductId } = useCart();
  const item = cart.items.find((entry) => entry.productId === product.id);
  const busy = busyProductId === product.id;
  const soldOut = product.availableStock <= 0;
  const displayBrand = product.displayBrand ?? product.brand;
  const suitableFor = splitValues(product.suitableFor, "\n");
  const occasions = splitValues(product.occasions, ",");
  const weather = splitValues(product.recommendedWeather, ",");
  return <>
    <div className="flex items-center justify-between">
      <Link href="/" className="flex min-h-11 items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="size-4" aria-hidden="true" />ဆိုင်သို့ပြန်မည်</Link>
      <Link href="/cart" className="flex min-h-11 items-center gap-2 text-sm text-primary"><ShoppingBag className="size-4" aria-hidden="true" />ခြင်း</Link>
    </div>
    <div className="mt-2 overflow-hidden rounded-lg border border-border bg-surface"><ProductImage src={product.imageReference} alt={`${product.brand} ${product.name}`} priority /></div>

    <section className="mt-5">
      <p className="text-sm font-medium text-muted-foreground">{displayBrand}{displayBrand !== product.brand ? ` · ${product.brand}` : ""}</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">{product.name}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{product.concentration} · {product.volumeMl} ml</p>
      <p className="mt-4 text-xl font-semibold tabular-nums">{formatMmk(product.priceMmk)}</p>
      <p className={`mt-2 text-sm ${soldOut ? "text-destructive" : "text-muted-foreground"}`}>{soldOut ? "ပစ္စည်းကုန်နေပါသည်" : `လက်ကျန် ${product.availableStock} ဘူး`}</p>
      {product.identityStatus ? <p className="mt-3 rounded-md border border-warning/30 bg-warning/5 px-3 py-2 text-xs leading-6 text-warning">{product.identityStatus}</p> : null}
    </section>

    <section className="mt-5" aria-labelledby="scent-profile-heading">
      <h2 id="scent-profile-heading" className="text-sm font-semibold">ရနံ့အမျိုးအစား</h2>
      <div className="mt-2"><TagList values={splitValues(product.scentProfile, ",")} /></div>
    </section>

    <section className="mt-6" aria-labelledby="purchase-heading">
      <h2 id="purchase-heading" className="sr-only">ဝယ်ယူရန်</h2>
      <Action product={product} item={item} busy={busy} onAdd={() => void add(product.id)} onSetQuantity={(quantity) => void setQuantity(product.id, quantity)} />
      <p className="mt-2 text-center text-xs text-muted-foreground">Full-size bottle ပုံသည် ရနံ့ကို ကိုးကားရန်သာဖြစ်ပြီး 10 ml decant ကို ဝယ်ယူရရှိပါမည်။</p>
    </section>

    <section className="mt-7 space-y-6 border-t border-border pt-6">
      <div><h2 className="text-base font-semibold">ရေမွှေးအကြောင်း</h2><p className="mt-2 text-sm leading-8 text-muted-foreground">{product.shortDescription}</p><div className="mt-4"><Paragraphs value={product.description} /></div></div>

      <div><h2 className="text-base font-semibold">Fragrance Notes</h2><dl className="mt-4 grid gap-4"><NoteGroup label="Top Notes — အစပိုင်းရနံ့" notes={product.topNotes} /><NoteGroup label="Middle Notes — အလယ်ပိုင်းရနံ့" notes={product.middleNotes} /><NoteGroup label="Base Notes — အခြေခံရနံ့" notes={product.baseNotes} /></dl></div>

      <div><h2 className="text-base font-semibold">ဘယ်လိုလူတွေ သုံးသင့်လဲ</h2><ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-7 text-muted-foreground">{suitableFor.map((value) => <li key={value}>{value}</li>)}</ul></div>

      <div><h2 className="text-base font-semibold">အသုံးပြုရန် သင့်တော်သောအချိန်</h2><div className="mt-2"><TagList values={occasions} /></div><p className="mt-2 text-xs text-muted-foreground">အယ်ဒီတာအကြံပြုချက်သာဖြစ်ပြီး ထုတ်လုပ်သူ၏ အာမခံချက်မဟုတ်ပါ။</p></div>

      <div><h2 className="text-base font-semibold">သင့်တော်သော ရာသီဥတု</h2><div className="mt-2"><TagList values={weather} /></div><p className="mt-2 text-xs text-muted-foreground">အယ်ဒီတာအကြံပြုချက်သာဖြစ်ပြီး ထုတ်လုပ်သူ၏ အာမခံချက်မဟုတ်ပါ။</p></div>
    </section>
  </>;
}
