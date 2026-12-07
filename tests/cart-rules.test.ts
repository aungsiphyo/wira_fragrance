import { describe, expect, it } from "vitest";
import { calculateCartTotals, getAvailableStock } from "@/features/cart/rules";

describe("cart business rules", () => {
  it("calculates sellable stock without reserving inventory", () => {
    expect(getAvailableStock(5, 2)).toBe(3);
    expect(getAvailableStock(2, 4)).toBe(0);
  });

  it("calculates integer MMK totals and excludes unavailable items", () => {
    expect(calculateCartTotals([
      { quantity: 2, subtotalMmk: 36000, isAvailable: true },
      { quantity: 1, subtotalMmk: 19000, isAvailable: false },
      { quantity: 1, subtotalMmk: 20000, isAvailable: true },
    ])).toEqual({ totalQuantity: 3, totalMmk: 56000 });
  });
});
