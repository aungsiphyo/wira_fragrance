import Link from "next/link";
import { AdminSettings } from "@/features/admin/AdminSettings";
import { AdminAuthRetry } from "@/features/admin/AdminAuthRetry";

export default async function AdminSettingsPage() {
  try { const { requireAdminSession } = await import("@/lib/server/admin"); await requireAdminSession(); } catch { return <main className="p-6"><AdminAuthRetry /></main>; }
  return <main className="min-h-dvh bg-background px-4 py-5"><div className="mx-auto w-full max-w-2xl"><Link href="/admin" className="text-sm text-muted-foreground">← Admin သို့ ပြန်သွားရန်</Link><h1 className="mt-4 text-2xl font-semibold">ဆိုင် Settings</h1><AdminSettings /></div></main>;
}
