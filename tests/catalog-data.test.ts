import { describe, expect, it } from "vitest";
import { actualProducts } from "@/features/catalog/data/actual-products";

describe("approved Phase 2.1 catalog input", () => {
  it("contains exactly the five supplied products and prices", () => {
    expect(actualProducts.map((product) => product.slug)).toEqual([
      "rasasi-hawas-ice-edp",
      "afnan-9pm-edp",
      "versace-eros-flame-edp",
      "ysl-y-edp",
      "jpg-le-male-le-parfum",
    ]);
    expect(actualProducts.map((product) => product.priceMmk)).toEqual([30000, 36000, 45000, 63000, 60000]);
    expect(actualProducts.some((product) => product.name.includes("REPLICA"))).toBe(false);
    expect(actualProducts.every((product) => product.volumeMl === 10)).toBe(true);
  });

  it("keeps the provisional YSL identity and source metadata explicit", () => {
    const ysl = actualProducts.find((product) => product.slug === "ysl-y-edp");
    expect(ysl?.identityStatus).toContain("Provisional");
    expect(ysl?.researchSource).toContain("yslbeauty.com");
    expect(ysl?.description).toContain("Yves Saint Laurent Y Eau de Parfum");
  });
});
