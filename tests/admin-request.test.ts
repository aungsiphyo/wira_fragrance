import { afterEach, describe, expect, it, vi } from "vitest";
import { adminFetch, resetAdminCsrfToken } from "@/features/admin/admin-request";

afterEach(() => {
  resetAdminCsrfToken();
  vi.unstubAllGlobals();
});

describe("admin request security", () => {
  it("gets a session-bound CSRF token and sends it with mutations", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, csrfToken: "csrf-test-token" }), { status: 200, headers: { "content-type": "application/json" } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetcher);

    await adminFetch("/api/admin/orders/order-1/approve", { method: "POST", body: "{}" });

    expect(fetcher).toHaveBeenNthCalledWith(1, "/api/auth/csrf", { cache: "no-store" });
    const mutationInit = fetcher.mock.calls[1]?.[1] as RequestInit;
    expect(new Headers(mutationInit.headers).get("x-wira-csrf")).toBe("csrf-test-token");
  });
});
