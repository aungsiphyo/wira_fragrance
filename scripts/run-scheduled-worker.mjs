const appUrl = process.env.APP_URL?.replace(/\/$/, "");
const schedulerSecret = process.env.SCHEDULER_SECRET;

if (!appUrl || !schedulerSecret) {
  console.error("APP_URL and SCHEDULER_SECRET are required");
  process.exitCode = 1;
} else {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25_000);

  try {
    const response = await fetch(`${appUrl}/api/internal/worker`, {
      method: "POST",
      headers: { authorization: `Bearer ${schedulerSecret}` },
      signal: controller.signal,
    });
    console.log(`Scheduled worker response: HTTP ${response.status}`);
    if (!response.ok) process.exitCode = 1;
  } catch (error) {
    console.error(error instanceof Error && error.name === "AbortError" ? "Scheduled worker timed out" : "Scheduled worker request failed");
    process.exitCode = 1;
  } finally {
    clearTimeout(timeout);
  }
}
