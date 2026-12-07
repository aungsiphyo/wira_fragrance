import type { CatalogProduct } from "@/features/catalog/types";
import { ProductCard } from "@/features/catalog/ProductCard";

export function CatalogGrid({ products }: { products: CatalogProduct[] }) {
  if (products.length === 0) return <div className="rounded-lg border border-dashed border-border bg-surface p-8 text-center text-sm text-muted-foreground">လက်ရှိတွင် ရွေးချယ်စရာ ရေမွှေးမရှိသေးပါ။</div>;
  return <div className="grid grid-cols-2 gap-3">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div>;
}
