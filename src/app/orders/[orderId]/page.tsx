import { TelegramAuthBootstrap } from "@/features/telegram/TelegramAuthBootstrap";
import { OrderDetailPage } from "@/features/checkout/OrderDetailPage";
import { ShopHeader } from "@/features/shop/ShopHeader";

export default async function OrderDetailRoute({ params }: { params: Promise<{ orderId: string }> }) {
  return <main className="min-h-dvh bg-background text-foreground"><div className="mx-auto w-full max-w-md px-4 pb-8 pt-5"><TelegramAuthBootstrap /><ShopHeader /><div className="pb-5 pt-6"><h1 className="text-2xl font-semibold tracking-tight">အော်ဒါအသေးစိတ်</h1></div><OrderDetailPage orderId={(await params).orderId} /></div></main>;
}
