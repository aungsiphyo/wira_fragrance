import { notFound } from "next/navigation";
import { TelegramAuthBootstrap } from "@/features/telegram/TelegramAuthBootstrap";
import { ProductDetail } from "@/features/catalog/ProductDetail";
import { getActiveProduct } from "@/features/catalog/server";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const product = await getActiveProduct((await params).slug);
  if (!product) notFound();
  return <main className="min-h-dvh bg-background text-foreground"><div className="mx-auto w-full max-w-md px-4 pb-32 pt-5"><TelegramAuthBootstrap /><ProductDetail product={product} /></div></main>;
}
