import { TelegramAuthBootstrap } from "@/features/telegram/TelegramAuthBootstrap";
import { CartPage } from "@/features/cart/CartPage";
import { ShopHeader } from "@/features/shop/ShopHeader";

export default function CartRoute() {
  return <main className="min-h-dvh bg-background text-foreground"><div className="mx-auto w-full max-w-md px-4 pb-8 pt-5"><TelegramAuthBootstrap /><ShopHeader /><div className="flex items-center justify-between pb-5 pt-6"><h1 className="text-2xl font-semibold tracking-tight">သင့်ခြင်း</h1><span className="text-sm text-muted-foreground">Phase 2</span></div><CartPage /></div></main>;
}
