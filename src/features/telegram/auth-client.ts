export type TelegramAuthResult = "authenticated" | "outside";

type FetchLike = typeof fetch;

async function fetchWithTimeout(input: RequestInfo | URL, init: RequestInit, timeoutMs: number, fetcher: FetchLike) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetcher(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function requireJson(response: Response) {
  if (!response.ok) {
    await response.text().catch(() => undefined);
    throw new Error(`Authentication request failed: ${response.status}`);
  }
  try {
    await response.json();
  } catch {
    throw new Error("Authentication response was not valid JSON");
  }
}

export async function authenticateTelegram(initData: string | undefined, fetcher: FetchLike = fetch, timeoutMs = 10_000): Promise<TelegramAuthResult> {
  if (!initData) {
    const response = await fetchWithTimeout("/api/auth/session", {}, timeoutMs, fetcher);
    if (response.status === 401) return "outside";
    await requireJson(response);
    return "authenticated";
  }

  const response = await fetchWithTimeout("/api/auth/telegram", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ initData }),
  }, timeoutMs, fetcher);
  await requireJson(response);
  return "authenticated";
}
