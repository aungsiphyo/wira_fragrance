import { PrismaClient } from "@prisma/client";
import { actualProducts } from "../src/features/catalog/data/actual-products";

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production" || process.env.DEPLOYMENT_ENV === "production") {
    throw new Error("Refusing to run the development seed in production");
  }
  await prisma.shopSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      deliveryEnabled: true,
      pickupEnabled: true,
      supportedTownships: ["ရန်ကုန် (စမ်းသပ်မှု)"],
      deliveryFeeMmk: 3000,
      reservationMinutes: 30,
      paymentSimulationEnabled: true,
      isDevelopment: true,
    },
  });

  const result = await prisma.product.createMany({
    data: actualProducts.map((product) => ({
      slug: product.slug,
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
      onHand: 10,
      reserved: 0,
      active: true,
      isSample: false,
      researchSource: product.researchSource,
    })),
    skipDuplicates: true,
  });
  console.log(`Seeded ${result.count} new actual development products; existing products were preserved.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
