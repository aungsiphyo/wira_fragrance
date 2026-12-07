"use client";

let csrfTokenPromise: Promise<string> | null = null;

async function getAdminCsrfToken() {
  if (!csrfTokenPromise) {
    csrfTokenPromise = fetch("/api/auth/csrf", { cache: "no-store" })
      .then(async (response) => {
        const body = await response.json().catch(() => null) as { csrfToken?: unknown; error?: string } | null;
        if (!response.ok || typeof body?.csrfToken !== "string" || body.csrfToken.length === 0) {
          throw new Error(body?.error ?? "Admin လုံခြုံရေး token မရရှိပါ။");
        }
        return body.csrfToken;
      })
      .catch((error) => {
        csrfTokenPromise = null;
        throw error;
      });
  }
  return csrfTokenPromise;
}

export function resetAdminCsrfToken() {
  csrfTokenPromise = null;
}

export async function adminFetch(input: RequestInfo | URL, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set("x-wira-csrf", await getAdminCsrfToken());
  return fetch(input, { ...init, headers });
}
