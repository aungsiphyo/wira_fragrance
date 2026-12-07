"use client";

import { useEffect } from "react";
import { TelegramAuthBootstrap } from "@/features/telegram/TelegramAuthBootstrap";

export function AdminAuthRetry() {
  useEffect(() => {
    const reload = () => window.location.reload();
    window.addEventListener("wira:auth-ready", reload);
    return () => window.removeEventListener("wira:auth-ready", reload);
  }, []);
  return <div className="mt-5"><TelegramAuthBootstrap /><p className="mt-3 text-center text-xs text-muted-foreground">အကောင့်စစ်ဆေးပြီးပါက Admin စာမျက်နှာကို ပြန်ဖွင့်ပါမယ်။</p></div>;
}
