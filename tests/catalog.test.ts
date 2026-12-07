import { beforeEach, describe, expect, it, vi } from "vitest";

const { findMany, findFirst, transaction, reservationFindMany } = vi.hoisted(() => ({ findMany: vi.fn(), findFirst: vi.fn(), transaction: vi.fn(), reservationFindMany: vi.fn() }));
vi.mock("@/lib/server/db", () => ({ db: { product: { findMany, findFirst }, $transaction: transaction, reservation: { findMany: reservationFindMany } } }));

import { getActiveProduct, getActiveProducts } from "@/features/catalog/server";

const product = {
  id: "product-1", slug: "rasasi-hawas-ice-edp", brand: "Rasasi", displayBrand: null, name: "Hawas Ice", concentration: "Eau de Parfum", volumeMl: 10,
  marketedGender: "Men", identityStatus: null, description: "Detailed Myanmar description", shortDescription: "Fresh", scentProfile: "Fresh, Aquatic", topNotes: ["Apple"], middleNotes: ["Plum"], baseNotes: ["Musk"],
  suitableFor: "အေးမြလန်းဆန်းသော ရနံ့ကြိုက်သူများ", occasions: "Daily Use", recommendedWeather: "Warm, Hot", researchSource: "https://example.com/source", imageReference: null, priceMmk: 30000, onHand: 5, reserved: 2, isSample: false,
};

beforeEach(() => { findMany.mockReset(); findFirst.mockReset(); reservationFindMany.mockReset(); transaction.mockReset(); reservationFindMany.mockResolvedValue([]); transaction.mockImplementation((work: (tx: unknown) => unknown) => work({ reservation: { findMany: reservationFindMany } })); });

describe("catalog queries", () => {
  it("requests active products only and calculates available stock", async () => {
    findMany.mockResolvedValue([product]);
    await expect(getActiveProducts()).resolves.toEqual([expect.objectContaining({ id: product.id, slug: product.slug, availableStock: 3, priceMmk: product.priceMmk })]);
    expect(findMany).toHaveBeenCalledWith({ where: { active: true }, orderBy: [{ brand: "asc" }, { name: "asc" }] });
  });

  it("retrieves a product by slug or id while requiring active state", async () => {
    findFirst.mockResolvedValue(product);
    await expect(getActiveProduct("sample-one")).resolves.toMatchObject({ id: "product-1", availableStock: 3 });
    expect(findFirst).toHaveBeenCalledWith({ where: { active: true, OR: [{ slug: "sample-one" }, { id: "sample-one" }] } });
  });

  it("maps the database-backed Myanmar detail fields without hardcoding catalog data", async () => {
    findFirst.mockResolvedValue(product);
    await expect(getActiveProduct(product.slug)).resolves.toMatchObject({
      brand: "Rasasi",
      volumeMl: 10,
      shortDescription: "Fresh",
      recommendedWeather: "Warm, Hot",
      researchSource: "https://example.com/source",
    });
  });

  it("normalizes missing catalog metadata from legacy records", async () => {
    findFirst.mockResolvedValue({ ...product, recommendedWeather: undefined, occasions: undefined, suitableFor: undefined });
    await expect(getActiveProduct(product.slug)).resolves.toMatchObject({ recommendedWeather: "", occasions: "", suitableFor: "" });
  });
});
