"use client";

import { useCallback, useEffect, useState } from "react";
import { adminFetch } from "@/features/admin/admin-request";

const money = new Intl.NumberFormat("en-US");
const fulfillmentNext: Record<string, string[]> = { CONFIRMED: ["PREPARING"], PREPARING: ["SHIPPED", "READY_FOR_PICKUP"], SHIPPED: ["COMPLETED"], READY_FOR_PICKUP: ["COMPLETED"] };

type AdminItem = { id: string; brandSnapshot: string; productNameSnapshot: string; quantity: number; unitPriceMmk: number };
type AdminReceipt = { id: string; source: string; mimeType: string | null; sizeBytes: number | null };
type AdminOrder = { publicOrderCode: string; status: string; isTestOrder: boolean; phone: string; totalMmk: number; fulfillmentNote: string | null; user: { firstName: string }; items: AdminItem[]; payment: { status: string } | null; receiptAttempts: AdminReceipt[] };

export function AdminOrderDetail({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<AdminOrder | null>(null);
  const [reference, setReference] = useState("");
  const [reason, setReason] = useState("");
  const [fulfillmentNote, setFulfillmentNote] = useState("");
  const [fulfillmentStatus, setFulfillmentStatus] = useState("");
  const [resolveException, setResolveException] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, { cache: "no-store" });
    const body = await response.json() as { order?: AdminOrder; error?: string };
    if (!response.ok || !body.order) throw new Error(body.error ?? "အော်ဒါမတွေ့ပါ။");
    setOrder(body.order);
    setFulfillmentStatus(fulfillmentNext[body.order.status]?.[0] ?? "");
    setFulfillmentNote(body.order.fulfillmentNote ?? "");
  }, [orderId]);

  useEffect(() => { const timer = window.setTimeout(() => void load().catch((error) => setMessage(error instanceof Error ? error.message : "အော်ဒါမဖတ်နိုင်ပါ။")), 0); return () => window.clearTimeout(timer); }, [load]);

  async function action(path: string, body: object) {
    setBusy(true);
    setMessage(null);
    try {
      const response = await adminFetch(`/api/admin/orders/${encodeURIComponent(orderId)}/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "လုပ်ဆောင်ချက် မအောင်မြင်ပါ။");
      setMessage("သိမ်းပြီးပါပြီ။");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "လုပ်ဆောင်ချက် မအောင်မြင်ပါ။");
    } finally {
      setBusy(false);
    }
  }

  if (!order) return <p className="mt-5 text-sm text-muted-foreground">အော်ဒါကို ဖတ်နေပါသည်…</p>;
  const nextStatuses = fulfillmentNext[order.status] ?? [];

  return <section className="mt-5 space-y-4">
    <div className="rounded-lg border border-border bg-surface p-4"><p className="text-xs text-muted-foreground">{order.publicOrderCode}</p><div className="mt-1 flex items-center gap-2"><h1 className="text-xl font-semibold">{order.status}</h1>{order.isTestOrder && <span className="rounded-md bg-muted px-2 py-1 text-xs">TEST</span>}</div><p className="mt-2 text-sm">{order.user.firstName} · {order.phone}</p><div className="mt-4 space-y-2 text-sm">{order.items.map((item) => <div key={item.id} className="flex justify-between"><span>{item.brandSnapshot} {item.productNameSnapshot} × {item.quantity}</span><span>{money.format(item.unitPriceMmk * item.quantity)}</span></div>)}<p className="flex justify-between border-t border-border pt-3 font-semibold"><span>စုစုပေါင်း</span><span>{money.format(order.totalMmk)} ကျပ်</span></p></div></div>
    {order.payment?.status === "REVIEW" || order.payment?.status === "EXCEPTION" ? <div className="rounded-lg border border-border bg-surface p-4"><h2 className="font-semibold">Payment အတည်ပြုရန်</h2>{order.isTestOrder && <p className="mt-2 rounded-md bg-muted p-3 text-sm leading-6">စမ်းသပ်မှုသာဖြစ်သည် — ငွေအစစ်မလွှဲပါနှင့်။ Test approval သည် stock/revenue မပြောင်းပါ။</p>}<label className="mt-3 block text-sm">လက်ခံရရှိသည့် transaction reference<input value={reference} onChange={(event) => setReference(event.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-border bg-background px-3" /></label>{order.status === "PAYMENT_EXCEPTION" && <label className="mt-3 flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={resolveException} onChange={(event) => setResolveException(event.target.checked)} /> Exception ကို ပြန်လည်ဖြေရှင်းပြီး အတည်ပြုမည်</label>}<button type="button" disabled={busy || !reference} onClick={() => { if (window.confirm("လက်ခံရရှိမှုကို စစ်ပြီးပြီလား။")) void action("approve", { verifiedAmountMmk: order.totalMmk, transactionReference: reference, resolveException }); }} className="mt-3 min-h-11 w-full rounded-md bg-primary px-4 text-sm text-primary-foreground disabled:opacity-50">ငွေလက်ခံရရှိကြောင်း အတည်ပြုမည်</button><label className="mt-4 block text-sm">ပယ်ဖျက်ရသည့်အကြောင်းပြချက်<textarea value={reason} onChange={(event) => setReason(event.target.value)} className="mt-1 min-h-20 w-full rounded-md border border-border bg-background p-3" /></label><button type="button" disabled={busy || !reason.trim()} onClick={() => void action("reject", { reason })} className="mt-2 min-h-11 w-full rounded-md border border-border px-4 text-sm disabled:opacity-50">Payment ပြန်ပယ်မည်</button></div> : null}
    {nextStatuses.length > 0 && <div className="rounded-lg border border-border bg-surface p-4"><h2 className="font-semibold">Order fulfillment</h2><select value={fulfillmentStatus} onChange={(event) => setFulfillmentStatus(event.target.value)} className="mt-3 min-h-11 w-full rounded-md border border-border bg-background px-3">{nextStatuses.map((status) => <option key={status} value={status}>{status}</option>)}</select><textarea value={fulfillmentNote} onChange={(event) => setFulfillmentNote(event.target.value)} placeholder="Fulfillment မှတ်ချက် (optional)" className="mt-3 min-h-20 w-full rounded-md border border-border bg-background p-3" /><button type="button" disabled={busy || !fulfillmentStatus} onClick={() => void action("fulfillment", { status: fulfillmentStatus, note: fulfillmentNote || null })} className="mt-3 min-h-11 w-full rounded-md bg-primary px-4 text-sm text-primary-foreground disabled:opacity-50">Fulfillment သိမ်းမည်</button></div>}
    {order.receiptAttempts.map((receipt) => <div key={receipt.id} className="rounded-lg border border-border bg-surface p-4"><p className="text-sm font-medium">Receipt · {receipt.source}{order.isTestOrder && " · TEST"}</p><p className="mt-1 text-xs text-muted-foreground">{receipt.mimeType} · {receipt.sizeBytes} bytes</p><a href={`/api/payment/receipts/${receipt.id}`} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-11 items-center rounded-md border border-border px-3 text-sm">Screenshot ကြည့်ရန်</a></div>)}
    {message && <p className="rounded-md bg-muted p-3 text-sm">{message}</p>}
  </section>;
}
