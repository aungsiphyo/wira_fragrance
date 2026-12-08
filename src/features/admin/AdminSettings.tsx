"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/features/admin/admin-request";

type Settings = {
  merchantName: string | null;
  merchantPhone: string | null;
  merchantQrReference: string | null;
  paymentEnabled: boolean;
  paymentSimulationEnabled: boolean;
  paymentInstructions: string | null;
  deliveryEnabled: boolean;
  pickupEnabled: boolean;
  supportedTownships: string[];
  deliveryFeeMmk: number | null;
  reservationMinutes: number;
  supportContact: string | null;
  lowStockThreshold: number;
  isDevelopment: boolean;
};

export function AdminSettings() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void fetch("/api/admin/settings", { cache: "no-store" })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok || !body.ok) throw new Error(body.error ?? "Settings မဖတ်နိုင်ပါ။");
        setSettings(body.settings);
      })
      .catch((error) => setMessage(error instanceof Error ? error.message : "Settings မဖတ်နိုင်ပါ။"));
  }, []);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!settings) return;
    setBusy(true);
    setMessage(null);
    const form = new FormData(event.currentTarget);
    const body = {
      merchantName: String(form.get("merchantName") || "") || null,
      merchantPhone: String(form.get("merchantPhone") || "") || null,
      merchantQrReference: settings.merchantQrReference,
      paymentEnabled: form.get("paymentEnabled") === "on",
      paymentSimulationEnabled: form.get("paymentSimulationEnabled") === "on",
      paymentInstructions: String(form.get("paymentInstructions") || "") || null,
      deliveryEnabled: form.get("deliveryEnabled") === "on",
      pickupEnabled: form.get("pickupEnabled") === "on",
      supportedTownships: String(form.get("supportedTownships") || "").split("\n").map((value) => value.trim()).filter(Boolean),
      deliveryFeeMmk: Number(form.get("deliveryFeeMmk")) || null,
      reservationMinutes: Number(form.get("reservationMinutes")),
      supportContact: String(form.get("supportContact") || "") || null,
      lowStockThreshold: Number(form.get("lowStockThreshold")),
    };
    try {
      const response = await adminFetch("/api/admin/settings", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Settings သိမ်း၍ မရပါ။");
      setSettings(result.settings);
      setMessage("Settings သိမ်းပြီးပါပြီ။");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Settings သိမ်း၍ မရပါ။");
    } finally {
      setBusy(false);
    }
  }

  async function uploadQr(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setMessage(null);
    const form = new FormData();
    form.set("qr", file);
    try {
      const response = await adminFetch("/api/admin/settings/qr", { method: "POST", body: form });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "QR upload မအောင်မြင်ပါ။");
      const refreshed = await fetch("/api/admin/settings", { cache: "no-store" }).then((value) => value.json());
      if (refreshed.ok) setSettings(refreshed.settings);
      setMessage("QR သိမ်းပြီးပါပြီ။ Payment မဖွင့်ခင် QR ကို တစ်ကြိမ်ပြန်စစ်ပါ။");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "QR upload မအောင်မြင်ပါ။");
    } finally {
      setBusy(false);
    }
  }

  if (!settings) return <p className="mt-5 text-sm text-muted-foreground">Settings ကို ဖတ်နေပါသည်…</p>;

  return (
    <form onSubmit={(event) => void save(event)} className="mt-5 space-y-4 rounded-lg border border-border bg-surface p-4">
      <p className="rounded-md bg-muted p-3 text-sm leading-6">Development mode ဖြစ်ပါတယ်။ Payment ကို ကိုယ်တိုင်စစ်ပြီးမှသာ ဖွင့်ပါ။ ပြင်ဆင်မှုများသည် ရှိပြီးသားအော်ဒါ totals မပြောင်းပါ။</p>
      <Field label="KBZPay အကောင့်အမည်"><input name="merchantName" defaultValue={settings.merchantName ?? ""} className="input" /></Field>
      <Field label="KBZPay ဖုန်းနံပါတ်"><input name="merchantPhone" defaultValue={settings.merchantPhone ?? ""} className="input" /></Field>
      <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" name="paymentEnabled" defaultChecked={settings.paymentEnabled} /> Payment ဖွင့်မည်</label>
      <label className="flex min-h-11 items-start gap-3 rounded-md border border-border p-3 text-sm"><input type="checkbox" name="paymentSimulationEnabled" defaultChecked={settings.paymentSimulationEnabled} disabled={!settings.isDevelopment} /><span><span className="block font-medium">Development test payment ဖွင့်မည်</span><span className="mt-1 block text-xs leading-5 text-muted-foreground">စမ်းသပ်မှုသာဖြစ်သည် — ငွေအစစ်မလွှဲပါနှင့်။ Test order များသည် stock/revenue ကို မပြောင်းပါ။</span></span></label>
      <Field label="Payment ညွှန်ကြားချက်"><textarea name="paymentInstructions" defaultValue={settings.paymentInstructions ?? ""} className="input min-h-24" /></Field>
      <Field label="KBZPay QR"><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void uploadQr(event)} className="block w-full text-sm" /><span className="mt-1 block text-xs text-muted-foreground">Simulation mode တွင် QR ကို customer ဆီ မပြပါ။ {settings.merchantQrReference ? "QR configured" : "QR မတင်ရသေးပါ"}</span></Field>
      <div className="grid grid-cols-2 gap-3"><label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="deliveryEnabled" defaultChecked={settings.deliveryEnabled} /> Delivery</label><label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="pickupEnabled" defaultChecked={settings.pickupEnabled} /> Pickup</label></div>
      <Field label="Township များ (တစ်ကြောင်းတစ်ခု)"><textarea name="supportedTownships" defaultValue={settings.supportedTownships.join("\n")} className="input min-h-24" /></Field>
      <div className="grid grid-cols-2 gap-3"><Field label="ပို့ဆောင်ခ"><input name="deliveryFeeMmk" type="number" defaultValue={settings.deliveryFeeMmk ?? 0} className="input" /></Field><Field label="Reservation မိနစ်"><input name="reservationMinutes" type="number" defaultValue={settings.reservationMinutes} className="input" /></Field></div>
      <div className="grid grid-cols-2 gap-3"><Field label="Low stock threshold"><input name="lowStockThreshold" type="number" defaultValue={settings.lowStockThreshold} className="input" /></Field><Field label="Support contact"><input name="supportContact" defaultValue={settings.supportContact ?? ""} className="input" /></Field></div>
      {message && <p className="rounded-md bg-muted p-3 text-sm">{message}</p>}
      <button type="submit" disabled={busy} className="min-h-11 w-full rounded-md bg-primary px-4 text-sm text-primary-foreground disabled:opacity-50">{busy ? "သိမ်းနေပါသည်…" : "Settings သိမ်းမည်"}</button>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-sm"><span className="mb-1 block text-muted-foreground">{label}</span>{children}</label>;
}
