"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { OrderView } from "@/features/checkout/types";
import { statusLabel } from "@/features/checkout/OrderListPage";

const money = new Intl.NumberFormat("en-US");

export function PaymentPage({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<OrderView | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { let active = true; void fetch(`/api/orders/${encodeURIComponent(orderId)}`, { cache: "no-store" }).then(async (response) => { const body = await response.json().catch(() => null) as { order?: OrderView; error?: string } | null; if (!response.ok || !body?.order) throw new Error(body?.error ?? "အော်ဒါကို မဖတ်နိုင်ပါ။"); if (active) setOrder(body.order); }).catch((caught) => { if (active) setError(caught instanceof Error ? caught.message : "အော်ဒါကို မဖတ်နိုင်ပါ။"); }); return () => { active = false; }; }, [orderId]);
  useEffect(() => { if (!order) return; const update = () => setRemaining(Math.max(0, new Date(order.expiresAt).getTime() - Date.now())); update(); const timer = window.setInterval(update, 1000); return () => window.clearInterval(timer); }, [order]);
  if (error) return <div className="rounded-lg border border-border bg-surface p-6 text-center"><p className="text-sm text-muted-foreground">{error}</p><Link href="/orders" className="mt-4 inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm text-primary-foreground">အော်ဒါများသို့ ပြန်သွားမည်</Link></div>;
  if (!order) return <div className="rounded-lg border border-border bg-surface p-6 text-sm text-muted-foreground">အော်ဒါကို ဖတ်နေပါသည်…</div>;
  const minutes = Math.floor(remaining / 60_000); const seconds = Math.floor(remaining / 1_000) % 60;
  return <div className="space-y-4"><section className="rounded-lg border border-border bg-surface p-5"><p className="text-xs text-muted-foreground">{order.publicOrderCode}</p><h1 className="mt-2 text-xl font-semibold">ငွေပေးချေမှု ပြင်ဆင်ရန်</h1><p className="mt-2 text-sm text-muted-foreground">အခြေအနေ — {statusLabel(order.status)}</p><p className="mt-4 text-2xl font-semibold">{money.format(order.totalMmk)} ကျပ်</p>{order.status === "PENDING_PAYMENT" && <p className="mt-3 text-sm text-muted-foreground">လက်ကျန်အချိန် {minutes}:{seconds.toString().padStart(2, "0")}</p>}</section><section className="rounded-lg border border-border bg-muted p-4 text-sm leading-7 text-muted-foreground">ယခုအဆင့်တွင် အမှန်တကယ် ငွေပေးချေမှု မဖွင့်ရသေးပါ။ KBZPay အကောင့်၊ ဖုန်းနံပါတ် သို့မဟုတ် QR အချက်အလက် မပြထားပါ။ Payment operations ကို Phase 4 တွင်သာ ထည့်သွင်းပါမည်။</section><Link href={`/orders/${order.id}`} className="flex min-h-11 items-center justify-center rounded-md border border-border bg-surface px-4 text-sm">အော်ဒါအသေးစိတ်ကြည့်မည်</Link></div>;
}
