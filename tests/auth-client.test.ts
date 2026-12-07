import { describe, expect, it } from "vitest";
import { authenticateTelegram } from "@/features/telegram/auth-client";

function response(status: number, body: unknown, jsonFails = false) {
  return { ok: status >= 200 && status < 300, status, text: async () => JSON.stringify(body), json: async () => { if (jsonFails) throw new Error("invalid json"); return body; } } as Response;
}

describe("Telegram auth client", () => {
  it("terminates on HTTP errors and invalid JSON", async () => {
    await expect(authenticateTelegram("signed", async () => response(500, "server error"))).rejects.toThrow();
    await expect(authenticateTelegram("signed", async () => response(200, null, true))).rejects.toThrow("valid JSON");
  });

  it("terminates on network timeout and restores an existing session", async () => {
    await expect(authenticateTelegram("signed", (_input, init) => new Promise<Response>((_, reject) => init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")))), 5)).rejects.toThrow();
    await expect(authenticateTelegram(undefined, async () => response(200, { authenticated: true }))).resolves.toBe("authenticated");
    await expect(authenticateTelegram(undefined, async () => response(401, { authenticated: false }))).resolves.toBe("outside");
  });
});
