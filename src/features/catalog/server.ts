import "server-only";

import { db } from "@/lib/server/db";
import { reconcileExpiredReservationsForProducts } from "@/lib/server/reservations";
import type { CatalogProduct } from "@/features/catalog/types";

function toCatalogProduct(product: {
  id: string;
  slug: string;
  brand: string;
  displayBrand: string | null;
  name: string;
  concentration: string;
  volumeMl: number;
  marketedGender: string | null;
  identityStatus: string | null;
  description?: string | null;
  shortDescription?: string | null;
  scentProfile?: string | null;
  topNotes?: string[] | null;
  middleNotes?: string[] | null;
  baseNotes?: string[] | null;
  suitableFor?: string | null;
  occasions?: string | null;
  recommendedWeather?: string | null;
  researchSource: string | null;
  imageReference: string | null;
  priceMmk: number;
  onHand: number;
  reserved: number;
  isSample: boolean;
}): CatalogProduct {
  return {
    id: product.id,
    slug: product.slug,
    brand: product.brand,
    displayBrand: product.displayBrand,
    name: product.name,
    concentration: product.concentration,
    volumeMl: product.volumeMl,
    marketedGender: product.marketedGender,
    identityStatus: product.identityStatus,
    description: product.description ?? "",
    shortDescription: product.shortDescription ?? "",
    scentProfile: product.scentProfile ?? "",
    topNotes: product.topNotes ?? [],
    middleNotes: product.middleNotes ?? [],
    baseNotes: product.baseNotes ?? [],
    suitableFor: product.suitableFor ?? "",
    occasions: product.occasions ?? "",
    recommendedWeather: product.recommendedWeather ?? "",
    researchSource: product.researchSource,
    imageReference: product.imageReference,
    priceMmk: product.priceMmk,
    availableStock: Math.max(0, product.onHand - product.reserved),
    isSample: product.isSample,
  };
}

export async function getActiveProducts() {
  const products = await db.product.findMany({
    where: { active: true },
    orderBy: [{ brand: "asc" }, { name: "asc" }],
  });
  const released = await reconcileExpiredReservationsForProducts(products.map((product) => product.id));
  if (released > 0) {
    const currentProducts = await db.product.findMany({ where: { active: true }, orderBy: [{ brand: "asc" }, { name: "asc" }] });
    return currentProducts.map(toCatalogProduct);
  }
  return products.map(toCatalogProduct);
}

export async function getActiveProduct(identifier: string) {
  const product = await db.product.findFirst({
    where: {
      active: true,
      OR: [{ slug: identifier }, { id: identifier }],
    },
  });
  return product ? toCatalogProduct(product) : null;
}

export { toCatalogProduct };
