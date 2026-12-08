"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { adminFetch } from "@/features/admin/admin-request";

type Product = {
  id: string;
  slug: string;
  brand: string;
  displayBrand: string | null;
  name: string;
  concentration: string;
  shortDescription: string;
  description: string;
  scentProfile: string;
  topNotes: string[];
  middleNotes: string[];
  baseNotes: string[];
  suitableFor: string;
  occasions: string;
  recommendedWeather: string;
  priceMmk: number;
  active: boolean;
  onHand: number;
  reserved: number;
  imageReference: string | null;
};

type Movement = { id: string; delta: number; reason: string; actor: string; createdAt: string };

function splitLines(value: string) {
  return value.split("\n").map((item) => item.trim()).filter(Boolean);
}

function joinLines(values: string[]) {
  return values.join("\n");
}

function productBody(form: HTMLFormElement, active: boolean) {
  const data = new FormData(form);
  return {
    slug: String(data.get("slug") ?? "").trim(),
    brand: String(data.get("brand") ?? "").trim(),
    displayBrand: String(data.get("displayBrand") ?? "").trim() || null,
    name: String(data.get("name") ?? "").trim(),
    concentration: String(data.get("concentration") ?? "").trim(),
    shortDescription: String(data.get("shortDescription") ?? "").trim(),
    description: String(data.get("description") ?? "").trim(),
    scentProfile: String(data.get("scentProfile") ?? "").trim(),
    topNotes: splitLines(String(data.get("topNotes") ?? "")),
    middleNotes: splitLines(String(data.get("middleNotes") ?? "")),
    baseNotes: splitLines(String(data.get("baseNotes") ?? "")),
    suitableFor: String(data.get("suitableFor") ?? "").trim(),
    occasions: String(data.get("occasions") ?? "").trim(),
    recommendedWeather: String(data.get("recommendedWeather") ?? "").trim(),
    priceMmk: Number(data.get("priceMmk")),
    active,
  };
}

export function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [historyProductId, setHistoryProductId] = useState<string | null>(null);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [imagePreviews, setImagePreviews] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const response = await fetch("/api/admin/products", { cache: "no-store" });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "ပစ္စည်းများ မဖတ်နိုင်ပါ။");
    setProducts(body.products);
    setLoaded(true);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load().catch((error) => { setLoaded(true); setMessage(error instanceof Error ? error.message : "ပစ္စည်းများ မဖတ်နိုင်ပါ။"); }), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => () => { Object.values(imagePreviews).forEach((url) => URL.revokeObjectURL(url)); }, [imagePreviews]);

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    try {
      const response = await adminFetch("/api/admin/products", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(productBody(form, false)) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Draft product ဖန်တီး၍ မရပါ။");
      form.reset();
      setMessage("Draft product ဖန်တီးပြီးပါပြီ။ Review ပြီးမှ ဖွင့်နိုင်ပါတယ်။");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Draft product ဖန်တီး၍ မရပါ။");
    }
  }

  async function save(product: Product, form: HTMLFormElement) {
    const data = new FormData(form);
    const response = await adminFetch(`/api/admin/products/${product.id}`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(productBody(form, data.get("active") === "on")) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? "Product သိမ်း၍ မရပါ။");
    setMessage(`${product.name} သိမ်းပြီးပါပြီ။`);
    await load();
  }

  async function uploadImage(product: Product, file: File) {
    const preview = URL.createObjectURL(file);
    setImagePreviews((current) => {
      if (current[product.id]) URL.revokeObjectURL(current[product.id]);
      return { ...current, [product.id]: preview };
    });
    const form = new FormData();
    form.set("image", file);
    try {
      const response = await adminFetch(`/api/admin/products/${product.id}/image`, { method: "POST", body: form });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Product image upload မအောင်မြင်ပါ။");
      setMessage(`${product.name} ပုံကို သိမ်းပြီးပါပြီ။`);
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Product image upload မအောင်မြင်ပါ။");
    }
  }

  async function stock(product: Product, delta: number) {
    const note = window.prompt(delta > 0 ? "Restock အကြောင်းပြချက်" : "Stock correction အကြောင်းပြချက်");
    if (!note?.trim()) return;
    try {
      const response = await adminFetch(`/api/admin/inventory/${product.id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ delta, reason: delta > 0 ? "RESTOCK" : "MANUAL_ADJUSTMENT", note: note.trim() }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Stock သိမ်း၍ မရပါ။");
      setMessage("Stock သိမ်းပြီးပါပြီ။");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Stock သိမ်း၍ မရပါ။");
    }
  }

  async function showHistory(productId: string) {
    if (historyProductId === productId) { setHistoryProductId(null); return; }
    try {
      const response = await fetch(`/api/admin/inventory?productId=${encodeURIComponent(productId)}`, { cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Stock history မဖတ်နိုင်ပါ။");
      setMovements(body.movements);
      setHistoryProductId(productId);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Stock history မဖတ်နိုင်ပါ။");
    }
  }

  if (!loaded) return <p className="mt-5 text-sm text-muted-foreground">ပစ္စည်းများကို ဖတ်နေပါသည်…</p>;

  return <div className="mt-5 space-y-5">
    <form onSubmit={(event) => void create(event)} className="space-y-3 rounded-lg border border-border bg-surface p-4">
      <div><h2 className="font-semibold">ပစ္စည်းအသစ်ထည့်ရန်</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">အသစ်ထည့်သောပစ္စည်းသည် Draft အဖြစ်စတင်ပြီး Review ပြီးမှသာ customer ဆီ ပြပါမယ်။</p></div>
      <div className="grid grid-cols-2 gap-3"><Field label="Slug *"><input required name="slug" placeholder="brand-product-name" className="input" /></Field><Field label="Brand *"><input required name="brand" className="input" /></Field></div>
      <Field label="Product name *"><input required name="name" className="input" /></Field>
      <div className="grid grid-cols-2 gap-3"><Field label="Concentration *"><input required name="concentration" placeholder="Eau de Parfum" className="input" /></Field><Field label="10 ml price *"><input required name="priceMmk" type="number" min="1" className="input" /></Field></div>
      <Field label="Short Myanmar description"><textarea name="shortDescription" className="input min-h-20" /></Field>
      <button type="submit" className="min-h-11 w-full rounded-md bg-primary px-4 text-sm text-primary-foreground">Draft သိမ်းမည်</button>
    </form>

    {products.length === 0 ? <p className="rounded-lg border border-border bg-surface p-5 text-sm text-muted-foreground">ပစ္စည်းမရှိသေးပါ။ အပေါ်က form မှ စတင်ထည့်နိုင်ပါတယ်။</p> : products.map((product) => <ProductEditor key={product.id} product={product} preview={imagePreviews[product.id]} onSave={(form) => void save(product, form).catch((error) => setMessage(error instanceof Error ? error.message : "Product သိမ်း၍ မရပါ။"))} onUpload={(file) => void uploadImage(product, file)} onStock={(delta) => void stock(product, delta)} onHistory={() => void showHistory(product.id)} historyOpen={historyProductId === product.id} movements={historyProductId === product.id ? movements : []} />)}
    {message && <p className="rounded-md bg-muted p-3 text-sm">{message}</p>}
  </div>;
}

function ProductEditor({ product, preview, onSave, onUpload, onStock, onHistory, historyOpen, movements }: { product: Product; preview?: string; onSave: (form: HTMLFormElement) => void; onUpload: (file: File) => void; onStock: (delta: number) => void; onHistory: () => void; historyOpen: boolean; movements: Movement[] }) {
  const image = preview ?? product.imageReference;
  return <form onSubmit={(event) => { event.preventDefault(); onSave(event.currentTarget); }} className="space-y-3 rounded-lg border border-border bg-surface p-4">
    <div className="flex items-start justify-between gap-3"><div><p className="text-xs text-muted-foreground">{product.brand}</p><h2 className="font-semibold">{product.name}</h2><p className="mt-1 text-xs text-muted-foreground">{product.active ? "Customer ဆီပြနေသည်" : "Draft / မပြသေးပါ"}</p></div><label className="flex min-h-11 items-center gap-2 text-xs"><input type="checkbox" name="active" defaultChecked={product.active} /> ဖွင့်ထားမည်</label></div>
    {image && <Image src={image} alt={`${product.brand} ${product.name}`} width={140} height={140} unoptimized className="h-36 w-36 rounded-md border border-border bg-white object-contain" />}
    <label className="block text-sm"><span className="mb-1 block text-muted-foreground">Product image</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0]; if (file) onUpload(file); }} className="block min-h-11 w-full text-sm" /><span className="mt-1 block text-xs text-muted-foreground">ပုံအသစ်သိမ်းပြီးမှ အဟောင်းကို ဖယ်ရှားပါမယ်။ 5 MB အောက်၊ JPEG/PNG/WebP သာ။</span></label>
    <div className="grid grid-cols-2 gap-3"><Field label="Slug"><input name="slug" defaultValue={product.slug} className="input" /></Field><Field label="Brand"><input name="brand" defaultValue={product.brand} className="input" /></Field></div>
    <div className="grid grid-cols-2 gap-3"><Field label="Display brand"><input name="displayBrand" defaultValue={product.displayBrand ?? ""} className="input" /></Field><Field label="Product name"><input name="name" defaultValue={product.name} className="input" /></Field></div>
    <div className="grid grid-cols-2 gap-3"><Field label="Concentration"><input name="concentration" defaultValue={product.concentration} className="input" /></Field><Field label="10 ml price"><input name="priceMmk" type="number" defaultValue={product.priceMmk} className="input" /></Field></div>
    <Field label="Short Myanmar description"><textarea name="shortDescription" defaultValue={product.shortDescription} className="input min-h-20" /></Field>
    <Field label="Detailed Myanmar description"><textarea name="description" defaultValue={product.description} className="input min-h-24" /></Field>
    <Field label="Scent profile"><input name="scentProfile" defaultValue={product.scentProfile} className="input" /></Field>
    <div className="grid grid-cols-3 gap-2"><Field label="Top notes"><textarea name="topNotes" defaultValue={joinLines(product.topNotes)} className="input min-h-24" /></Field><Field label="Middle notes"><textarea name="middleNotes" defaultValue={joinLines(product.middleNotes)} className="input min-h-24" /></Field><Field label="Base notes"><textarea name="baseNotes" defaultValue={joinLines(product.baseNotes)} className="input min-h-24" /></Field></div>
    <div className="grid grid-cols-2 gap-3"><Field label="Suitable users"><textarea name="suitableFor" defaultValue={product.suitableFor} className="input min-h-20" /></Field><Field label="Recommended occasions"><textarea name="occasions" defaultValue={product.occasions} className="input min-h-20" /></Field></div>
    <Field label="Recommended weather"><input name="recommendedWeather" defaultValue={product.recommendedWeather} className="input" /></Field>
    <div className="rounded-md border border-border p-3 text-sm"><p className="font-medium">Inventory</p><div className="mt-2 grid grid-cols-3 gap-2 text-center"><Metric label="On hand" value={product.onHand} /><Metric label="Reserved" value={product.reserved} /><Metric label="Available" value={product.onHand - product.reserved} /></div><div className="mt-3 grid grid-cols-3 gap-2"><button type="button" onClick={() => onStock(1)} className="min-h-11 rounded-md border border-border text-xs">+1 Restock</button><button type="button" onClick={() => onStock(-1)} className="min-h-11 rounded-md border border-border text-xs">-1 Correction</button><button type="button" onClick={onHistory} className="min-h-11 rounded-md border border-border text-xs">{historyOpen ? "History ပိတ်မည်" : "History ကြည့်မည်"}</button></div>{historyOpen && <div className="mt-3 space-y-2 border-t border-border pt-3">{movements.length === 0 ? <p className="text-xs text-muted-foreground">Movement မရှိသေးပါ။</p> : movements.map((movement) => <div key={movement.id} className="flex justify-between gap-2 text-xs"><span>{movement.reason} · {movement.actor}</span><span className={movement.delta < 0 ? "text-red-700" : "text-green-700"}>{movement.delta > 0 ? "+" : ""}{movement.delta}</span></div>)}</div>}</div>
    <button type="submit" className="min-h-11 w-full rounded-md bg-primary px-4 text-sm text-primary-foreground">Product သိမ်းမည်</button>
  </form>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block text-sm"><span className="mb-1 block text-muted-foreground">{label}</span>{children}</label>; }
function Metric({ label, value }: { label: string; value: number }) { return <div><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 font-semibold tabular-nums">{value}</p></div>; }
