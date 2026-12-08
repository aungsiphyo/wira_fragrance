import { PrismaClient } from "@prisma/client";
import { actualProducts } from "../src/features/catalog/data/actual-products";

if (process.env.NODE_ENV === "production" || process.env.DEPLOYMENT_ENV === "production") {
  throw new Error("Refusing to import the development catalog in production");
}

const prisma = new PrismaClient();

function productData(product: (typeof actualProducts)[number]) {
  return {
    brand: product.brand,
    displayBrand: product.displayBrand ?? null,
    name: product.name,
    concentration: product.concentration,
    volumeMl: product.volumeMl,
    marketedGender: product.marketedGender,
    identityStatus: product.identityStatus ?? null,
    description: product.description,
    shortDescription: product.shortDescription,
    scentProfile: product.scentProfile.join(", "),
    topNotes: product.topNotes,
    middleNotes: product.middleNotes,
    baseNotes: product.baseNotes,
    suitableFor: product.suitableFor.join("\n"),
    occasions: product.occasions.join(", "),
    recommendedWeather: product.recommendedWeather.join(", "),
    imageReference: product.imageReference,
    priceMmk: product.priceMmk,
    researchSource: product.researchSource,
    active: true,
    isSample: false,
  };
}

async function main() {
  const result = await prisma.$transaction(async (tx) => {
    const samples = await tx.product.findMany({
      where: { isSample: true },
      select: {
        id: true,
        slug: true,
        _count: { select: { cartItems: true, orderItems: true, reservations: true, movements: true } },
      },
    });
    const sampleIds = samples.map((sample) => sample.id);
    const cartItems = sampleIds.length === 0 ? { count: 0 } : await tx.cartItem.deleteMany({ where: { productId: { in: sampleIds } } });
    let deletedSamples = 0;
    let deactivatedSamples = 0;
    for (const sample of samples) {
      const hasHistory = sample._count.orderItems > 0 || sample._count.reservations > 0 || sample._count.movements > 0;
      if (hasHistory) {
        await tx.product.update({ where: { id: sample.id }, data: { active: false } });
        deactivatedSamples += 1;
      } else {
        await tx.product.delete({ where: { id: sample.id } });
        deletedSamples += 1;
      }
    }

    let created = 0;
    let updated = 0;
    for (const product of actualProducts) {
      const data = productData(product);
      const existing = await tx.product.findUnique({ where: { slug: product.slug }, select: { id: true } });
      if (existing) {
        await tx.product.update({ where: { id: existing.id }, data });
        updated += 1;
      } else {
        await tx.product.create({ data: { slug: product.slug, ...data, onHand: 10, reserved: 0 } });
        created += 1;
      }
    }
    return { removedCartItems: cartItems.count, deletedSamples, deactivatedSamples, created, updated };
  }, { maxWait: 10_000, timeout: 30_000 });

  console.log(`Imported ${actualProducts.length} actual products: ${result.created} created, ${result.updated} updated.`);
  console.log(`Removed ${result.deletedSamples} unused fictional samples and deactivated ${result.deactivatedSamples} samples with history.`);
  console.log(`Reconciled ${result.removedCartItems} cart items belonging to fictional samples.`);
  console.log("Newly created products use 10 units each as development-only stock fixtures; owner confirmation is required before release.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Actual catalog import failed");
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
