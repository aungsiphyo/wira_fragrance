"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

const money = new Intl.NumberFormat("en-US");

type PaymentView = {
  id: string;
  publicOrderCode: string;
  status: string;
  isTestOrder: boolean;
  totalMmk: number;
  subtotalMmk: number;
  deliveryFeeMmk: number;
  expiresAt: string;
  items: Array<{ productId: string; productName: string; brand: string; concentration: string; unitPriceMmk: number; quantity: number; subtotalMmk: number }>;
  payment: { status: string; rejectionReason: string | null; receiptCount: number };
  settings: { paymentEnabled: boolean; simulationEnabled: boolean; merchantName: string | null; merchantPhone: string | null; paymentInstructions: string | null; isDevelopment: boolean; supportContact: string | null };
};

function paymentStatus(status: string) {
  const labels: Record<string, string> = { PENDING_PAYMENT: "ငွေပေးချေရန် စောင့်နေသည်", PAYMENT_REVIEW: "ငွေလွှဲ စစ်ဆေးနေသည်", PAYMENT_REJECTED: "ပြန်လည်တင်ရန် လိုအပ်သည်", PAYMENT_EXCEPTION: "ဆိုင်ဘက်မှ ထပ်မံစစ်ဆေးနေသည်", CONFIRMED: "ငွေပေးချေမှု အတည်ပြုပြီး", PREPARING: "အော်ဒါ ပြင်ဆင်နေသည်", SHIPPED: "ပို့ဆောင်နေသည်", READY_FOR_PICKUP: "လာယူရန် အသင့်", COMPLETED: "ပြီးစီးပြီ", EXPIRED: "သက်တမ်းကုန်ပြီ", CANCELLED: "ပယ်ဖျက်ပြီး" };
  return labels[status] ?? status;
}

export function PaymentPage({ orderId }: { orderId: string }) {
  const [payment, setPayment] = useState<PaymentView | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const response = await fetch(`/api/payment/${encodeURIComponent(orderId)}`, { cache: "no-store" });
      const body = await response.json().catch(() => null) as { payment?: PaymentView; error?: string } | null;
      if (!response.ok || !body?.payment) throw new Error(body?.error ?? "ငွေပေးချေမှုအချက်အလက် မဖတ်နိုင်ပါ။");
      setPayment(body.payment);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "ငွေပေးချေမှုအချက်အလက် မဖတ်နိုင်ပါ။");
    }
  }, [orderId]);

  useEffect(() => { const timer = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(timer); }, [load]);
  useEffect(() => { if (!payment) return; const update = () => setRemaining(Math.max(0, new Date(payment.expiresAt).getTime() - Date.now())); update(); const timer = window.setInterval(update, 1000); return () => window.clearInterval(timer); }, [payment]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function submit() {
    if (!file || !payment) return;
    setBusy(true);
    setUploadMessage(null);
    try {
      const form = new FormData();
      form.set("receipt", file);
      form.set("submissionKey", crypto.randomUUID());
      const response = await fetch(`/api/payment/${encodeURIComponent(orderId)}/receipt`, { method: "POST", body: form, signal: AbortSignal.timeout(30_000) });
      const body = await response.json().catch(() => null) as { receipt?: { status: string }; error?: string } | null;
      if (!response.ok) throw new Error(body?.error ?? "Screenshot တင်၍ မရပါ။");
      setUploadMessage(body?.receipt?.status === "PAYMENT_EXCEPTION" ? "Test receipt ရရှိပါပြီ။ Admin က exception အဖြစ် စစ်ဆေးပေးပါမယ်။" : "Test receipt ရရှိပါပြီ။ Admin က စမ်းသပ်မှုအဖြစ် စစ်ဆေးပေးပါမယ်။");
      setFile(null);
      if (preview) URL.revokeObjectURL(preview);
      setPreview(null);
      await load();
    } catch (caught) {
      setUploadMessage(caught instanceof Error ? caught.message : "Screenshot တင်၍ မရပါ။ ပြန်လည်ကြိုးစားပါ။");
    } finally {
      setBusy(false);
    }
  }

  if (error) return <div className="rounded-lg border border-border bg-surface p-6 text-center"><p className="text-sm text-muted-foreground">{error}</p><Link href="/orders" className="mt-4 inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm text-primary-foreground">အော်ဒါများသို့ ပြန်သွားမည်</Link></div>;
  if (!payment) return <div className="rounded-lg border border-border bg-surface p-6 text-sm text-muted-foreground">ငွေပေးချေမှုအချက်အလက်ကို ဖတ်နေပါသည်…</div>;

  const minutes = Math.floor(remaining / 60_000);
  const seconds = Math.floor(remaining / 1_000) % 60;
  const canSubmit = ["PENDING_PAYMENT", "PAYMENT_REJECTED", "PAYMENT_EXCEPTION", "EXPIRED", "CANCELLED"].includes(payment.status);
  const receiptFlowEnabled = payment.settings.paymentEnabled || payment.settings.simulationEnabled;

  return <div className="space-y-4">
    <section className="rounded-lg border border-border bg-surface p-5"><p className="text-xs text-muted-foreground">{payment.publicOrderCode}</p><h1 className="mt-2 text-xl font-semibold">ငွေပေးချေမှု</h1><p className="mt-2 text-sm text-muted-foreground">အခြေအနေ — {paymentStatus(payment.status)}</p><p className="mt-4 text-2xl font-semibold">{money.format(payment.totalMmk)} ကျပ်</p>{payment.isTestOrder && <p className="mt-3 rounded-md border border-border bg-muted p-3 text-sm leading-6">စမ်းသပ်မှုသာဖြစ်သည် — ငွေအစစ်မလွှဲပါနှင့်။ ဤအော်ဒါသည် stock နှင့် real revenue ကို မပြောင်းပါ။</p>}{payment.status === "PENDING_PAYMENT" && <p className="mt-3 text-sm text-muted-foreground">လက်ကျန်အချိန် {minutes}:{seconds.toString().padStart(2, "0")}</p>}</section>
    <section className="rounded-lg border border-border bg-surface p-4"><h2 className="font-semibold">အော်ဒါအကြောင်းအရာ</h2><div className="mt-3 space-y-2 text-sm">{payment.items.map((item) => <div key={item.productId} className="flex justify-between gap-3"><span>{item.brand} {item.productName} × {item.quantity}</span><span className="shrink-0">{money.format(item.subtotalMmk)}</span></div>)}<div className="flex justify-between border-t border-border pt-3"><span>ပစ္စည်းဖိုး</span><span>{money.format(payment.subtotalMmk)} ကျပ်</span></div><div className="flex justify-between"><span>ပို့ဆောင်ခ</span><span>{money.format(payment.deliveryFeeMmk)} ကျပ်</span></div></div></section>
    {receiptFlowEnabled && canSubmit && <section className="space-y-4 rounded-lg border border-border bg-surface p-4"><h2 className="font-semibold">{payment.settings.simulationEnabled ? "Test payment စမ်းသပ်ရန်" : "KBZPay ငွေလွှဲရန်"}</h2>{payment.settings.simulationEnabled ? <p className="rounded-md border border-border bg-muted p-3 text-sm leading-6">စမ်းသပ်မှုသာဖြစ်သည် — ငွေအစစ်မလွှဲပါနှင့်။ မည်သည့် test image ကိုမဆို receipt flow စမ်းသပ်ရန် တင်နိုင်ပါတယ်။</p> : <><p className="text-sm leading-7 text-muted-foreground">အောက်ပါပမာဏအတိုင်း ငွေလွှဲပြီး Screenshot ကို တစ်ကြိမ်သာ တင်ပေးပါ။ Screenshot တင်ပြီးပါက ဆိုင်ဘက်မှ စစ်ဆေးနေချိန်တွင် ထပ်မံငွေလွှဲရန် မလိုပါ။</p><div className="rounded-md bg-muted p-3 text-sm"><p>အကောင့်အမည် — <span className="font-medium text-foreground">{payment.settings.merchantName}</span></p><p className="mt-2">ဖုန်းနံပါတ် — <button type="button" className="font-medium text-primary underline" onClick={() => void navigator.clipboard.writeText(payment.settings.merchantPhone ?? "")}>{payment.settings.merchantPhone}</button></p><p className="mt-2">ငွေပမာဏ — <button type="button" className="font-semibold text-primary underline" onClick={() => void navigator.clipboard.writeText(String(payment.totalMmk))}>{money.format(payment.totalMmk)} ကျပ်</button></p></div>{payment.settings.paymentInstructions && <p className="whitespace-pre-wrap text-sm leading-7 text-muted-foreground">{payment.settings.paymentInstructions}</p>}<div className="overflow-hidden rounded-md border border-border bg-white p-3"><Image src={`/api/payment/${encodeURIComponent(orderId)}/qr`} alt="KBZPay QR" width={280} height={280} unoptimized className="mx-auto h-auto w-full max-w-[280px]" /><a href={`/api/payment/${encodeURIComponent(orderId)}/qr`} download={`wira-${payment.publicOrderCode}-kbzpay-qr.png`} className="mt-3 flex min-h-11 items-center justify-center rounded-md border border-border text-sm">QR သိမ်းမည်</a></div></>}
      <div className="border-t border-border pt-4"><label className="block text-sm font-medium">{payment.settings.simulationEnabled ? "Test receipt တင်ရန်" : "ငွေလွှဲ Screenshot တင်ရန်"}</label><input type="file" accept="image/jpeg,image/png,image/webp" className="mt-2 block w-full text-sm" onChange={(event) => { const next = event.target.files?.[0] ?? null; if (preview) URL.revokeObjectURL(preview); setFile(next); setPreview(next ? URL.createObjectURL(next) : null); setUploadMessage(null); }} />{preview && <Image src={preview} alt="ရွေးထားသော Screenshot" width={640} height={640} unoptimized className="mt-3 max-h-64 w-full rounded-md object-contain" />}{uploadMessage && <p className="mt-3 text-sm text-primary">{uploadMessage}</p>}<button type="button" disabled={!file || busy} onClick={() => void submit()} className="mt-3 min-h-11 w-full rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50">{busy ? "တင်နေပါသည်…" : payment.settings.simulationEnabled ? "Test receipt တင်မည်" : "Screenshot တင်မည်"}</button></div>
    </section>}
    {!receiptFlowEnabled && <section className="rounded-lg border border-border bg-muted p-4 text-sm leading-7 text-muted-foreground">Payment စနစ်ကို ယခု development အဆင့်တွင် မဖွင့်ရသေးပါ။ ဤအော်ဒါကို အချက်အလက်အဖြစ်သာ သိမ်းထားပါတယ်။</section>}
    {payment.status === "PAYMENT_REVIEW" && <section className="rounded-lg border border-border bg-muted p-4 text-sm leading-7">{payment.isTestOrder ? "Test receipt ရရှိပါပြီ။ Admin က စမ်းသပ်မှုအဖြစ် စစ်ဆေးနေပါတယ်။" : "Screenshot ရရှိပါပြီ။ ဆိုင်ဘက်မှ ငွေလွှဲကို စစ်ဆေးနေပါတယ်။ ထပ်မံငွေလွှဲရန် မလိုပါ။"}</section>}
    {payment.status === "PAYMENT_REJECTED" && payment.payment.rejectionReason && <section className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm leading-7 text-red-900">ပြန်လည်တင်ရန် အကြောင်းပြချက် — {payment.payment.rejectionReason}</section>}
    <Link href={`/orders/${payment.id}`} className="flex min-h-11 items-center justify-center rounded-md border border-border bg-surface px-4 text-sm">အော်ဒါအသေးစိတ်ကြည့်မည်</Link>
  </div>;
}
