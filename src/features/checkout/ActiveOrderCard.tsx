"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { OrderView } from "@/features/checkout/types";

export function ActiveOrderCard() {
  const [order, setOrder] = useState<OrderView | null>(null);
  useEffect(() => {
    let active = true;
    const load = () => { void fetch("/api/orders", { cache: "no-store" }).then(async (response) => { if (!response.ok) return; const body = await response.json().catch(() => null) as { orders?: OrderView[] } | null; const current = body?.orders?.find((item) => ["PENDING_PAYMENT", "PAYMENT_REVIEW", "PAYMENT_REJECTED", "PAYMENT_EXCEPTION"].includes(item.status)); if (active) setOrder(current ?? null); }).catch(() => undefined); };
    const timer = window.setTimeout(load, 0);
    window.addEventListener("wira:auth-ready", load);
    return () => { active = false; window.clearTimeout(timer); window.removeEventListener("wira:auth-ready", load); };
  }, []);
  if (!order) return null;
  return <section className="mb-4 rounded-lg border border-primary/20 bg-surface p-4"><p className="text-xs text-muted-foreground">လက်ရှိအော်ဒါ</p><p className="mt-1 font-semibold">{order.publicOrderCode}</p><p className="mt-1 text-sm text-muted-foreground">ငွေပေးချေမှုအဆင့်ကို ဆက်လုပ်နိုင်ပါတယ်။</p><Link href={`/payment/${order.id}`} className="mt-3 inline-flex min-h-10 items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground">အော်ဒါကို ဆက်လုပ်မည်</Link></section>;
}
