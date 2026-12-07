"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ProductImage } from "@/features/catalog/ProductImage";
import type { OrderView } from "@/features/checkout/types";
import { statusLabel } from "@/features/checkout/OrderListPage";

const money = new Intl.NumberFormat("en-US");

export function OrderDetailPage({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<OrderView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => { setLoading(true); try { const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, { cache: "no-store" }); const body = await response.json().catch(() => null) as { order?: OrderView; error?: string } | null; if (!response.ok || !body?.order) throw new Error(body?.error ?? "အော်ဒါကို မဖတ်နိုင်ပါ။"); setOrder(body.order); } catch (caught) { setError(caught instanceof Error ? caught.message : "အော်ဒါကို မဖတ်နိုင်ပါ။"); } finally { setLoading(false); } }, [orderId]);
  useEffect(() => { const timer = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(timer); }, [load]);
  async function cancel() { if (!window.confirm("ဤအော်ဒါကို ပယ်ဖျက်မည်မှာ သေချာပါသလား။")) return; setBusy(true); try { const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}/cancel`, { method: "POST" }); const body = await response.json().catch(() => null) as { order?: OrderView; error?: string } | null; if (!response.ok || !body?.order) throw new Error(body?.error ?? "အော်ဒါကို ပယ်ဖျက်၍ မရပါ။"); setOrder(body.order); } catch (caught) { setError(caught instanceof Error ? caught.message : "အော်ဒါကို ပယ်ဖျက်၍ မရပါ။"); } finally { setBusy(false); } }
  if (loading) return <div className="rounded-lg border border-border bg-surface p-6 text-sm text-muted-foreground">အော်ဒါကို ဖတ်နေပါသည်…</div>;
  if (!order) return <div className="rounded-lg border border-border bg-surface p-6 text-center"><p className="text-sm text-muted-foreground">{error ?? "အော်ဒါ မတွေ့ပါ။"}</p><Link href="/orders" className="mt-4 inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm text-primary-foreground">အော်ဒါများသို့ ပြန်သွားမည်</Link></div>;
  return <div className="space-y-4">{error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">{error}</div>}<section className="rounded-lg border border-border bg-surface p-4"><div className="flex justify-between gap-3"><div><p className="text-xs text-muted-foreground">အော်ဒါနံပါတ်</p><h1 className="mt-1 text-lg font-semibold">{order.publicOrderCode}</h1></div><span className="text-right text-xs text-muted-foreground">{statusLabel(order.status)}</span></div><div className="mt-4 space-y-3">{order.items.map((item) => <div key={item.productId} className="flex gap-3"><div className="w-14 shrink-0 overflow-hidden rounded-md"><ProductImage src={item.imageReference} alt={item.productName} /></div><div className="min-w-0 flex-1 text-sm"><p className="font-medium">{item.productName}</p><p className="text-muted-foreground">{item.quantity} × {money.format(item.unitPriceMmk)} ကျပ်</p></div><p className="text-sm tabular-nums">{money.format(item.subtotalMmk)} ကျပ်</p></div>)}</div><div className="mt-4 space-y-2 border-t border-border pt-3 text-sm"><div className="flex justify-between"><span>ပစ္စည်းဖိုး</span><span>{money.format(order.subtotalMmk)} ကျပ်</span></div><div className="flex justify-between"><span>ပို့ဆောင်ခ</span><span>{money.format(order.deliveryFeeMmk)} ကျပ်</span></div><div className="flex justify-between text-base font-semibold"><span>စုစုပေါင်း</span><span>{money.format(order.totalMmk)} ကျပ်</span></div></div></section>{order.status === "PENDING_PAYMENT" && <><Link href={`/payment/${order.id}`} className="flex min-h-11 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">ငွေပေးချေမှုစာမျက်နှာသို့</Link><button type="button" disabled={busy} onClick={() => void cancel()} className="min-h-11 w-full rounded-md border border-border bg-surface px-4 text-sm disabled:opacity-50">အော်ဒါပယ်ဖျက်မည်</button></>}</div>;
}
