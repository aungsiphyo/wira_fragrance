"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { OrderView } from "@/features/checkout/types";

const money = new Intl.NumberFormat("en-US");
const labels: Record<OrderView["status"], string> = { PENDING_PAYMENT: "ငွေပေးချေရန် စောင့်နေသည်", PAYMENT_REVIEW: "ငွေပေးချေမှု စစ်ဆေးနေသည်", PAYMENT_REJECTED: "ငွေပေးချေမှု ပြန်လည်လိုအပ်သည်", PAYMENT_EXCEPTION: "စစ်ဆေးရန် လိုအပ်သည်", CONFIRMED: "အတည်ပြုပြီး", PREPARING: "ပြင်ဆင်နေသည်", SHIPPED: "ပို့ဆောင်နေသည်", READY_FOR_PICKUP: "လာယူရန် အသင့်", COMPLETED: "ပြီးစီးပြီ", EXPIRED: "သက်တမ်းကုန်ပြီ", CANCELLED: "ပယ်ဖျက်ပြီး" };

export function OrderListPage() {
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try { const response = await fetch("/api/orders", { cache: "no-store" }); const body = await response.json().catch(() => null) as { orders?: OrderView[]; error?: string } | null; if (!response.ok) throw new Error(body?.error ?? "အော်ဒါများကို မဖတ်နိုင်ပါ။"); setOrders(body?.orders ?? []); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "အော်ဒါများကို မဖတ်နိုင်ပါ။"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { const initialLoad = window.setTimeout(() => void load(), 0); const onAuth = () => void load(); window.addEventListener("wira:auth-ready", onAuth); return () => { window.clearTimeout(initialLoad); window.removeEventListener("wira:auth-ready", onAuth); }; }, [load]);
  if (loading) return <div className="rounded-lg border border-border bg-surface p-6 text-sm text-muted-foreground">အော်ဒါများကို ဖတ်နေပါသည်…</div>;
  if (error) return <div className="rounded-lg border border-border bg-surface p-6 text-center"><p className="text-sm text-muted-foreground">{error}</p><button type="button" onClick={() => void load()} className="mt-4 min-h-11 rounded-md bg-primary px-4 text-sm text-primary-foreground">ပြန်လည်ကြိုးစားမည်</button></div>;
  if (orders.length === 0) return <div className="rounded-lg border border-dashed border-border bg-surface p-8 text-center"><p className="text-lg font-semibold">အော်ဒါ မရှိသေးပါ</p><p className="mt-2 text-sm text-muted-foreground">ရေမွှေးများကို ရွေးချယ်ပြီး မှာယူနိုင်ပါတယ်။</p><Link href="/" className="mt-5 inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm text-primary-foreground">ဆိုင်သို့သွားမည်</Link></div>;
  return <div className="space-y-3">{orders.map((order) => <Link key={order.id} href={`/payment/${order.id}`} className="block rounded-lg border border-border bg-surface p-4"><div className="flex items-start justify-between gap-3"><div><p className="font-semibold">{order.publicOrderCode}</p><p className="mt-1 text-xs text-muted-foreground">{new Date(order.createdAt).toLocaleDateString("my-MM")}</p></div><span className="text-right text-xs text-muted-foreground">{labels[order.status]}</span></div><div className="mt-3 flex justify-between text-sm"><span>{order.items.length} မျိုး · {order.items.reduce((sum, item) => sum + item.quantity, 0)} ဘူး</span><span className="font-semibold">{money.format(order.totalMmk)} ကျပ်</span></div>{order.status === "PENDING_PAYMENT" && <p className="mt-3 text-xs text-primary">အော်ဒါကို ဆက်လုပ်ရန် နှိပ်ပါ →</p>}</Link>)}</div>;
}

export function statusLabel(status: OrderView["status"]) { return labels[status]; }
