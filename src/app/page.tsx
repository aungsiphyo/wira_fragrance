import { ArrowRight, ShoppingBag } from "lucide-react";
import { TelegramAuthBootstrap } from "@/features/telegram/TelegramAuthBootstrap";

export default function HomePage() {
  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-8 pt-5">
        <header className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-muted-foreground">Wira</p>
            <h1 className="mt-1 text-xl font-semibold tracking-tight">Fragrance</h1>
          </div>
          <div className="flex size-11 items-center justify-center rounded-full border border-border bg-surface" aria-label="Shopping bag">
            <ShoppingBag className="size-5" aria-hidden="true" />
          </div>
        </header>

        <section className="flex flex-1 flex-col justify-center py-16">
          <TelegramAuthBootstrap />
          <p className="mb-3 text-sm font-medium text-primary">မင်္ဂလာပါ</p>
          <h2 className="max-w-xs text-3xl font-semibold leading-tight tracking-tight">Your everyday scent, in a simple 10 ml decant.</h2>
          <p className="mt-4 max-w-sm text-sm leading-7 text-muted-foreground">
            Wira Fragrance Mini App foundation is ready. Catalog and ordering features will be added in the next phase.
          </p>
          <div className="mt-8 flex items-center gap-3 rounded-lg border border-border bg-surface p-4 text-sm">
            <span className="size-2 rounded-full bg-emerald-600" aria-hidden="true" />
            <span className="text-muted-foreground">Foundation status: ready for review</span>
            <ArrowRight className="ml-auto size-4 text-muted-foreground" aria-hidden="true" />
          </div>
        </section>

        <footer className="border-t border-border pt-4 text-xs text-muted-foreground">Authentic fragrance decants · Myanmar-first</footer>
      </div>
    </main>
  );
}
