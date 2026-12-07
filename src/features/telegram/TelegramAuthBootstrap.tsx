"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, RefreshCw } from "lucide-react";
import { authenticateTelegram } from "@/features/telegram/auth-client";

type AuthState = "loading" | "success" | "outside" | "error";

export function TelegramAuthBootstrap() {
  const [state, setState] = useState<AuthState>("loading");
  async function authenticate() {
    setState("loading");
    try {
      const initData = window.Telegram?.WebApp?.initData;
      const webApp = window.Telegram?.WebApp;
      if (webApp) { webApp.ready(); webApp.expand(); }
      const result = await authenticateTelegram(initData);
      setState(result === "authenticated" ? "success" : "outside");
      if (result === "authenticated") window.dispatchEvent(new Event("wira:auth-ready"));
    } catch { setState("error"); }
  }
  useEffect(() => {
    const timer = window.setTimeout(() => void authenticate(), 0);
    return () => window.clearTimeout(timer);
  }, []);
  if (state === "success") return null;
  if (state === "loading") return <Status icon={<LoaderCircle className="size-5 animate-spin" />} text="Telegram အကောင့်ကို စစ်ဆေးနေပါသည်…" />;
  if (state === "outside") return <Status text="ဤဆိုင်ကို Telegram Mini App မှ ဖွင့်ပါ။" />;
  return <Status icon={<RefreshCw className="size-5" />} text="ချိတ်ဆက်မှု မအောင်မြင်ပါ။ ပြန်လည်ကြိုးစားပါ။" action={<button onClick={() => void authenticate()} className="mt-4 min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">ပြန်လည်ကြိုးစားမည်</button>} />;
}

function Status({ icon, text, action }: { icon?: React.ReactNode; text: string; action?: React.ReactNode }) {
  return <div className="rounded-lg border border-border bg-surface p-4 text-sm text-muted-foreground"><div className="flex items-center gap-2">{icon}{text}</div>{action}</div>;
}
