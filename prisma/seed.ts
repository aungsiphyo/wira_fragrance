import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const sampleProducts = [
  ["sample-atelier-citrus", "Atelier Sample", "Citrus Day", "Eau de Parfum", ["bergamot", "lemon"], ["neroli", "tea"], ["cedar", "musk"]],
  ["sample-amber-night", "Wira Sample", "Amber Night", "Eau de Parfum", ["cardamom", "orange"], ["amber", "jasmine"], ["vanilla", "sandalwood"]],
  ["sample-green-tea", "Wira Sample", "Green Tea", "Eau de Toilette", ["citrus", "green tea"], ["fig leaf", "mint"], ["musk", "woods"]],
  ["sample-rose-musk", "Wira Sample", "Rose Musk", "Eau de Parfum", ["pear", "rose"], ["peony", "violet"], ["musk", "cashmere wood"]],
  ["sample-woody-spice", "Wira Sample", "Woody Spice", "Eau de Parfum", ["pepper", "grapefruit"], ["nutmeg", "cypress"], ["vetiver", "patchouli"]],
  ["sample-soft-vanilla", "Wira Sample", "Soft Vanilla", "Eau de Parfum", ["almond", "coconut"], ["vanilla", "heliotrope"], ["tonka", "amber"]],
  ["sample-blue-marine", "Wira Sample", "Blue Marine", "Eau de Toilette", ["sea notes", "lime"], ["lavender", "rosemary"], ["cedar", "musk"]],
  ["sample-white-floral", "Wira Sample", "White Floral", "Eau de Parfum", ["lychee", "freesia"], ["lily", "jasmine"], ["musk", "amber"]],
  ["sample-smoky-leather", "Wira Sample", "Smoky Leather", "Eau de Parfum", ["saffron", "pepper"], ["leather", "rose"], ["oud", "amber"]],
  ["sample-clean-linen", "Wira Sample", "Clean Linen", "Eau de Toilette", ["aldehydes", "lemon"], ["cotton flower", "iris"], ["white musk", "cedar"]],
].map(([slug, brand, name, concentration, topNotes, middleNotes, baseNotes], index) => ({
  slug: slug as string,
  brand: brand as string,
  name: name as string,
  concentration: concentration as string,
  description: "Development-only fictional sample. Verify all product information before production.",
  scentProfile: "Development sample scent profile",
  topNotes: topNotes as string[],
  middleNotes: middleNotes as string[],
  baseNotes: baseNotes as string[],
  suitableFor: "Development sample only",
  occasions: "Development sample only",
  priceMmk: 18000 + index * 1000,
  onHand: 5,
  reserved: 0,
  active: false,
  isSample: true,
}));

async function main() {
  for (const product of sampleProducts) {
    await prisma.product.upsert({ where: { slug: product.slug }, update: product, create: product });
  }
  console.log(`Seeded ${sampleProducts.length} fictional development products.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
