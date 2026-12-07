import { TelegramAuthBootstrap } from "@/features/telegram/TelegramAuthBootstrap";
import { requireAdminSession } from "@/lib/server/admin";
import { AdminDashboard } from "@/features/admin/AdminDashboard";
import { AdminAuthRetry } from "@/features/admin/AdminAuthRetry";

export default async function AdminPage() {
  try { await requireAdminSession(); } catch { return <main className="flex min-h-dvh items-center justify-center bg-background px-4"><div className="w-full max-w-md rounded-lg border border-border bg-surface p-6 text-center"><h1 className="text-lg font-semibold">ခွင့်ပြုချက် စစ်ဆေးနေပါသည်</h1><p className="mt-2 text-sm leading-7 text-muted-foreground">ပိုင်ရှင် Telegram အကောင့်ဖြင့် စစ်ဆေးပြီး Admin စာမျက်နှာကို ဖွင့်ပေးပါမယ်။</p><AdminAuthRetry /></div></main>; }
  return <main className="min-h-dvh bg-background text-foreground"><div className="mx-auto w-full max-w-2xl px-4 pb-12 pt-5"><TelegramAuthBootstrap /><div className="border-b border-border pb-4"><p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">WIRA ADMIN</p><h1 className="mt-1 text-2xl font-semibold">ဆိုင်စီမံရန်</h1></div><AdminDashboard /></div></main>;
}
