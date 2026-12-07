import { TelegramAuthBootstrap } from "@/features/telegram/TelegramAuthBootstrap";
import { CatalogGrid } from "@/features/catalog/CatalogGrid";
import { getActiveProducts } from "@/features/catalog/server";
import { ShopHeader } from "@/features/shop/ShopHeader";
import { ActiveOrderCard } from "@/features/checkout/ActiveOrderCard";

export default async function HomePage() {
  const products = await getActiveProducts();
  return <main className="min-h-dvh bg-background text-foreground"><div className="mx-auto w-full max-w-md px-4 pb-28 pt-4"><TelegramAuthBootstrap /><ShopHeader /><ActiveOrderCard /><section className="pb-5 pt-5"><h1 className="text-2xl font-semibold tracking-tight">ရေမွှေးများ</h1><p className="mt-1 text-sm leading-7 text-muted-foreground">သင့်စိတ်ကြိုက် ရနံ့ကို 10 ml မှစ၍ ရွေးချယ်ပါ။</p></section><CatalogGrid products={products} /><footer className="border-t border-border pb-4 pt-5 text-xs text-muted-foreground">Authentic fragrance decants · Myanmar-first</footer></div></main>;
}
