"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ProductImage } from "@/features/catalog/ProductImage";
import type { CheckoutStateView, OrderView } from "@/features/checkout/types";

const money = new Intl.NumberFormat("en-US");
const emptyState: CheckoutStateView = {
  cart: { items: [], totalQuantity: 0, totalMmk: 0, warnings: [] },
  csrfToken: "",
  settings: { deliveryEnabled: false, pickupEnabled: false, supportedTownships: [], deliveryFeeMmk: null, reservationMinutes: 30, isDevelopment: true, paymentSimulationEnabled: false },
  draft: { customerName: "", phone: "", fulfillmentMethod: null, township: "", address: "", orderNotes: "" },
  profileName: "",
  activeOrder: null,
};

function messageFor(error: unknown) {
  return error instanceof Error ? error.message : "Checkout ချိတ်ဆက်မှု မအောင်မြင်ပါ။";
}

export function CheckoutPage() {
  const [state, setState] = useState<CheckoutStateView>(emptyState);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<OrderView | null>(null);
  const idempotencyKey = useRef<string>(crypto.randomUUID());
  const draftTimer = useRef<number | null>(null);
  const draftSequence = useRef(0);
  const draftRef = useRef(state.draft);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 20_000);
    try {
      const response = await fetch("/api/checkout", { signal: controller.signal, cache: "no-store" });
      const body = await response.json().catch(() => null) as { error?: string } & Partial<CheckoutStateView>;
      if (!response.ok) throw new Error(body.error ?? "Checkout ကို မဖွင့်နိုင်ပါ။");
      const nextState = body as CheckoutStateView;
      draftRef.current = nextState.draft;
      setState(nextState);
    } catch (caught) {
      setError(caught instanceof DOMException && caught.name === "AbortError" ? "တောင်းဆိုမှု ကြာမြင့်နေပါသည်။ ပြန်လည်ကြိုးစားပါ။" : messageFor(caught));
    } finally {
      window.clearTimeout(timer);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialLoad = window.setTimeout(() => void load(), 0);
    const onAuth = () => void load();
    window.addEventListener("wira:auth-ready", onAuth);
    return () => {
      window.removeEventListener("wira:auth-ready", onAuth);
      window.clearTimeout(initialLoad);
      if (draftTimer.current) window.clearTimeout(draftTimer.current);
    };
  }, [load]);

  const updateDraft = (patch: Partial<CheckoutStateView["draft"]>) => {
    const nextDraft = { ...draftRef.current, ...patch };
    draftRef.current = nextDraft;
    setState((current) => ({ ...current, draft: nextDraft }));
    draftSequence.current += 1;
    const sequence = draftSequence.current;
    if (draftTimer.current) window.clearTimeout(draftTimer.current);
    draftTimer.current = window.setTimeout(() => {
      setSaving(true);
      void fetch("/api/checkout/draft", { method: "PUT", headers: { "content-type": "application/json", "x-wira-csrf": state.csrfToken }, body: JSON.stringify(nextDraft) })
        .then((response) => { if (!response.ok) throw new Error("အချက်အလက် သိမ်းဆည်းမရပါ။"); return response.json(); })
        .then(() => { if (sequence === draftSequence.current) setSaving(false); })
        .catch(() => { if (sequence === draftSequence.current) setSaving(false); });
    }, 450);
  };

  const deliveryFee = useMemo(() => state.draft.fulfillmentMethod === "DELIVERY" ? state.settings.deliveryFeeMmk ?? 0 : 0, [state.draft.fulfillmentMethod, state.settings.deliveryFeeMmk]);
  const total = state.cart.totalMmk + deliveryFee;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!state.draft.fulfillmentMethod) { setError("ပို့ဆောင်မှုနည်းလမ်းကို ရွေးပါ။"); return; }
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/orders", { method: "POST", headers: { "content-type": "application/json", "x-wira-csrf": state.csrfToken }, body: JSON.stringify({ idempotencyKey: idempotencyKey.current, ...state.draft, quote: { items: state.cart.items.map((item) => ({ productId: item.productId, quantity: item.quantity, priceMmk: item.priceMmk })), subtotalMmk: state.cart.totalMmk, deliveryFeeMmk: deliveryFee, totalMmk: total } }) });
      const body = await response.json().catch(() => null) as { error?: string; order?: OrderView } | null;
      if (!response.ok || !body?.order) throw new Error(body?.error ?? "အော်ဒါ ဖန်တီး၍ မရပါ။");
      setCreatedOrder(body.order);
    } catch (caught) {
      setError(messageFor(caught));
      await load();
    } finally { setSubmitting(false); }
  }

  if (loading) return <div className="rounded-lg border border-border bg-surface p-6 text-sm text-muted-foreground" aria-busy="true">Checkout ကို ပြင်ဆင်နေပါသည်…</div>;
  if (error && state.cart.items.length === 0) return <div className="rounded-lg border border-border bg-surface p-6 text-center"><p className="text-sm text-muted-foreground">{error}</p><button type="button" onClick={() => void load()} className="mt-4 min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">ပြန်လည်ကြိုးစားမည်</button></div>;
  if (createdOrder) return <OrderCreated order={createdOrder} />;
  if (state.activeOrder) return <div className="space-y-4"><div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">လက်ရှိ အော်ဒါတစ်ခု ရှိပြီးသားဖြစ်ပါတယ်။ ထိုအော်ဒါကို ဆက်လုပ်ပါ သို့မဟုတ် ပယ်ဖျက်ပြီးမှ အော်ဒါအသစ်တင်ပါ။</div><Link href={`/payment/${state.activeOrder.id}`} className="flex min-h-11 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">လက်ရှိအော်ဒါကို ဆက်လုပ်မည်</Link></div>;
  return <form onSubmit={submit} className="space-y-4">
    {error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm leading-6 text-red-900">{error}</div>}
    {state.settings.isDevelopment && <div className="rounded-lg border border-border bg-muted p-3 text-xs leading-6 text-muted-foreground">Development စမ်းသပ်မှုအတွက် ပို့ဆောင်မှု setting များကို အသုံးပြုနေပါသည်။ {state.settings.paymentSimulationEnabled ? "စမ်းသပ်မှုသာဖြစ်သည် — ငွေအစစ်မလွှဲပါနှင့်။" : "အမှန်တကယ် ငွေပေးချေမှုအချက်အလက် မထည့်ရသေးပါ။"}</div>}
    <section className="rounded-lg border border-border bg-surface p-4"><h1 className="text-lg font-semibold">မှာယူသူအချက်အလက်</h1><label className="mt-4 block text-sm">အမည်<input required minLength={2} maxLength={120} value={state.draft.customerName} onChange={(event) => updateDraft({ customerName: event.target.value })} className="mt-1 min-h-11 w-full rounded-md border border-border bg-background px-3" /></label><label className="mt-3 block text-sm">ဖုန်းနံပါတ်<input required value={state.draft.phone} onChange={(event) => updateDraft({ phone: event.target.value })} className="mt-1 min-h-11 w-full rounded-md border border-border bg-background px-3" /></label></section>
    <section className="rounded-lg border border-border bg-surface p-4"><h2 className="font-semibold">လက်ခံမည့်နည်းလမ်း</h2><div className="mt-3 grid grid-cols-2 gap-2">{state.settings.deliveryEnabled && <label className="rounded-md border border-border p-3 text-sm"><input type="radio" name="fulfillment" checked={state.draft.fulfillmentMethod === "DELIVERY"} onChange={() => updateDraft({ fulfillmentMethod: "DELIVERY" })} /> <span className="ml-1">အိမ်အရောက်</span></label>}{state.settings.pickupEnabled && <label className="rounded-md border border-border p-3 text-sm"><input type="radio" name="fulfillment" checked={state.draft.fulfillmentMethod === "PICKUP"} onChange={() => updateDraft({ fulfillmentMethod: "PICKUP", township: "", address: "" })} /> <span className="ml-1">လာယူမည်</span></label>}</div>{state.draft.fulfillmentMethod === "DELIVERY" && <><label className="mt-3 block text-sm">မြို့နယ်<select required value={state.draft.township} onChange={(event) => updateDraft({ township: event.target.value })} className="mt-1 min-h-11 w-full rounded-md border border-border bg-background px-3"><option value="">ရွေးချယ်ပါ</option>{state.settings.supportedTownships.map((township) => <option key={township} value={township}>{township}</option>)}</select></label><label className="mt-3 block text-sm">လိပ်စာ<textarea required minLength={5} maxLength={1000} value={state.draft.address} onChange={(event) => updateDraft({ address: event.target.value })} className="mt-1 min-h-24 w-full rounded-md border border-border bg-background px-3 py-2" /></label></>}</section>
    <label className="block rounded-lg border border-border bg-surface p-4 text-sm">မှတ်ချက်<textarea maxLength={500} value={state.draft.orderNotes} onChange={(event) => updateDraft({ orderNotes: event.target.value })} className="mt-1 min-h-20 w-full rounded-md border border-border bg-background px-3 py-2" /></label>
    <section className="rounded-lg border border-border bg-surface p-4"><h2 className="font-semibold">အော်ဒါအနှစ်ချုပ်</h2><div className="mt-3 space-y-3">{state.cart.items.map((item) => <div key={item.id} className="flex gap-3"><div className="w-14 shrink-0 overflow-hidden rounded-md"><ProductImage src={item.imageReference} alt={item.name} /></div><div className="min-w-0 flex-1 text-sm"><p className="font-medium">{item.name}</p><p className="text-muted-foreground">{item.quantity} × {money.format(item.priceMmk)} ကျပ်</p></div><p className="text-sm tabular-nums">{money.format(item.subtotalMmk)} ကျပ်</p></div>)}</div><div className="mt-4 space-y-2 border-t border-border pt-3 text-sm"><div className="flex justify-between"><span>ပစ္စည်းဖိုး</span><span>{money.format(state.cart.totalMmk)} ကျပ်</span></div><div className="flex justify-between"><span>ပို့ဆောင်ခ</span><span>{money.format(deliveryFee)} ကျပ်</span></div><div className="flex justify-between text-base font-semibold"><span>စုစုပေါင်း</span><span>{money.format(total)} ကျပ်</span></div></div><button type="submit" disabled={submitting || saving || state.cart.items.length === 0} className="mt-5 min-h-11 w-full rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">{submitting ? "အော်ဒါဖန်တီးနေပါသည်…" : "အော်ဒါတင်မည်"}</button></section>
  </form>;
}

function OrderCreated({ order }: { order: OrderView }) {
  return <div className="rounded-lg border border-border bg-surface p-6 text-center"><p className="text-sm text-muted-foreground">အော်ဒါဖန်တီးပြီးပါပြီ</p><h1 className="mt-2 text-xl font-semibold">{order.publicOrderCode}</h1><p className="mt-2 text-sm">စုစုပေါင်း {money.format(order.totalMmk)} ကျပ်</p><Link href={`/payment/${order.id}`} className="mt-5 flex min-h-11 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">အော်ဒါကို ဆက်ကြည့်မည်</Link></div>;
}
