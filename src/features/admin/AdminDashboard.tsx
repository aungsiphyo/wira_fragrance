"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminFetch } from "@/features/admin/admin-request";

const money = new Intl.NumberFormat("en-US");

type Dashboard = { revenueMmk: number; orderCount: number; pendingReviews: number; fulfillment: number; lowStock: Array<{ id: string; brand: string; name: string; onHand: number; reserved: number }>; failedNotifications: number };
type AdminOrder = { id: string; publicOrderCode: string; status: string; isTestOrder: boolean; totalMmk: number; createdAt: string; user: { firstName: string; lastName: string | null }; payment: { status: string } | null };
type FailedNotification = { id: string; recipientKey: string; attempts: number; lastError: string | null; order: { publicOrderCode: string } | null };

export function AdminDashboard() {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [notifications, setNotifications] = useState<FailedNotification[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    void Promise.all([
      fetch("/api/admin/dashboard", { cache: "no-store" }).then((response) => response.json()),
      fetch("/api/admin/orders?status=PAYMENT_REVIEW", { cache: "no-store" }).then((response) => response.json()),
      fetch("/api/admin/notifications", { cache: "no-store" }).then((response) => response.json()),
    ]).then(([dashboardBody, ordersBody, notificationsBody]) => {
      if (!active) return;
      if (!dashboardBody.ok || !ordersBody.ok || !notificationsBody.ok) throw new Error("Admin အချက်အလက်ကို ဖတ်၍ မရပါ။");
      setDashboard(dashboardBody.dashboard);
      setOrders(ordersBody.orders ?? []);
      setNotifications(notificationsBody.notifications ?? []);
    }).catch((caught) => { if (active) setError(caught instanceof Error ? caught.message : "Admin အချက်အလက်ကို ဖတ်၍ မရပါ။"); });
    return () => { active = false; };
  }, [refresh]);

  async function retryNotification(id: string) {
    try {
      const response = await adminFetch(`/api/admin/notifications/${id}/retry`, { method: "POST" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Notification ပြန်ပို့၍ မရပါ။");
      setNotifications((current) => current.filter((item) => item.id !== id));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Notification ပြန်ပို့၍ မရပါ။");
    }
  }

  if (error) return <section className="mt-5 rounded-lg border border-border bg-surface p-5 text-center"><p className="text-sm text-muted-foreground">{error}</p><button type="button" onClick={() => { setError(null); setRefresh((value) => value + 1); }} className="mt-4 min-h-11 rounded-md bg-primary px-4 text-sm text-primary-foreground">ပြန်လည်ကြိုးစားမည်</button></section>;
  if (!dashboard) return <p className="mt-5 text-sm text-muted-foreground">Admin အချက်အလက်ကို ဖတ်နေပါသည်…</p>;

  return <div className="mt-5 space-y-5">
    <section className="grid grid-cols-2 gap-3"><Metric label="ယနေ့ အတည်ပြုပြီးငွေ" value={`${money.format(dashboard.revenueMmk)} ကျပ်`} /><Metric label="ယနေ့အော်ဒါ" value={String(dashboard.orderCount)} /><Metric label="စစ်ဆေးရန်" value={String(dashboard.pendingReviews)} /><Metric label="Fulfillment" value={String(dashboard.fulfillment)} /></section>
    <section className="rounded-lg border border-border bg-surface p-4"><div className="flex items-center justify-between"><h2 className="font-semibold">ငွေလွှဲစစ်ဆေးရန်</h2><button type="button" onClick={() => setRefresh((value) => value + 1)} className="min-h-11 rounded-md border border-border px-3 text-sm">Refresh</button></div>{orders.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">စစ်ဆေးရန်အော်ဒါ မရှိသေးပါ။</p> : <div className="mt-3 space-y-2">{orders.map((order) => <Link key={order.id} href={`/admin/orders/${order.id}`} className="flex min-h-14 items-center justify-between gap-3 rounded-md border border-border p-3"><span><span className="block font-medium">{order.publicOrderCode} {order.isTestOrder && <span className="text-xs text-primary">(TEST)</span>}</span><span className="text-xs text-muted-foreground">{order.user.firstName} · {money.format(order.totalMmk)} ကျပ်</span></span><span className="text-xs text-primary">စစ်ဆေးရန် →</span></Link>)}</div>}</section>
    <section className="rounded-lg border border-border bg-surface p-4"><h2 className="font-semibold">Stock သတိပေးချက်</h2>{dashboard.lowStock.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">လက်ကျန်နည်းသောပစ္စည်း မရှိပါ။</p> : <div className="mt-3 space-y-2">{dashboard.lowStock.map((product) => <p key={product.id} className="flex justify-between text-sm"><span>{product.brand} {product.name}</span><span>{product.onHand - product.reserved} ရှိ</span></p>)}</div>}</section>
    {notifications.length > 0 && <section className="rounded-lg border border-border bg-surface p-4"><h2 className="font-semibold">ပို့မရသေးသော notification</h2><div className="mt-3 space-y-2">{notifications.map((notification) => <div key={notification.id} className="flex items-center justify-between gap-3 rounded-md border border-border p-3 text-xs"><span><span className="block font-medium">{notification.order?.publicOrderCode ?? "Order"}</span><span className="text-muted-foreground">{notification.recipientKey} · ကြိုးစားမှု {notification.attempts}</span></span><button type="button" onClick={() => void retryNotification(notification.id)} className="min-h-11 shrink-0 rounded-md border border-border px-3">ပြန်ပို့မည်</button></div>)}</div></section>}
    <section className="rounded-lg border border-border bg-surface p-4"><h2 className="font-semibold">အခြားစီမံမှု</h2><div className="mt-3 grid grid-cols-2 gap-2"><Link href="/admin/products" className="flex min-h-11 items-center justify-center rounded-md border border-border text-sm">ပစ္စည်းများ</Link><Link href="/admin/settings" className="flex min-h-11 items-center justify-center rounded-md border border-border text-sm">ဆိုင် Settings</Link></div>{dashboard.failedNotifications > 0 && <p className="mt-3 text-sm text-primary">ပို့မရသေးသော notification {dashboard.failedNotifications} ခု ရှိပါတယ်။</p>}</section>
  </div>;
}

function Metric({ label, value }: { label: string; value: string }) { return <div className="rounded-lg border border-border bg-surface p-3"><p className="text-xs leading-5 text-muted-foreground">{label}</p><p className="mt-2 text-lg font-semibold">{value}</p></div>; }
