import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/server/session", () => ({ requireSession: vi.fn().mockRejectedValue(new Error("Authentication required")) }));
vi.mock("@/lib/server/cart", () => ({ CartError: class CartError extends Error {}, getCartResponse: vi.fn() }));

import { GET } from "@/app/api/cart/route";

describe("cart API authorization", () => {
  it("rejects an unauthenticated cart read", async () => {
    const response = await GET(new Request("http://localhost:3000/api/cart"));
    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({ code: "AUTH_REQUIRED" });
  });
});
