import Link from "next/link";
import { AdminProducts } from "@/features/admin/AdminProducts";
import { AdminAuthRetry } from "@/features/admin/AdminAuthRetry";

export default async function AdminProductsPage() {
  try { const { requireAdminSession } = await import("@/lib/server/admin"); await requireAdminSession(); } catch { return <main className="p-6"><AdminAuthRetry /></main>; }
  return <main className="min-h-dvh bg-background px-4 py-5"><div className="mx-auto w-full max-w-2xl"><Link href="/admin" className="text-sm text-muted-foreground">← Admin သို့ ပြန်သွားရန်</Link><h1 className="mt-4 text-2xl font-semibold">ပစ္စည်းများ စီမံရန်</h1><AdminProducts /></div></main>;
}
