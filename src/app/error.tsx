"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="flex min-h-dvh items-center justify-center bg-background px-4"><div className="w-full max-w-md rounded-lg border border-border bg-surface p-6 text-center"><h1 className="text-lg font-semibold">ဆိုင်ကို ဖွင့်မရသေးပါ</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">ချိတ်ဆက်မှု မအောင်မြင်ပါ။ ခဏနေပြီး ပြန်လည်ကြိုးစားပါ။</p><button type="button" onClick={reset} className="mt-5 min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">ပြန်လည်ကြိုးစားမည်</button></div></main>;
}
