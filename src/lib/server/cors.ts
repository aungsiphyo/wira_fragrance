import "server-only";

import { NextResponse } from "next/server";
import { getEnv } from "@/lib/server/env";

const telegramWebOrigins = new Set([
  "https://web.telegram.org",
  "https://weba.telegram.org",
  "https://webk.telegram.org",
  "https://webz.telegram.org",
]);

export function getTrustedBrowserOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return null;
  const requestOrigin = new URL(request.url).origin;
  const appOrigin = new URL(getEnv().APP_URL).origin;
  return origin === requestOrigin || origin === appOrigin || telegramWebOrigins.has(origin) ? origin : null;
}

export function withTrustedCors(request: Request, response: NextResponse) {
  const origin = getTrustedBrowserOrigin(request);
  if (origin) {
    response.headers.set("access-control-allow-origin", origin);
    response.headers.set("access-control-allow-credentials", "true");
    response.headers.set("vary", "Origin");
  }
  return response;
}

export function handleCartPreflight(request: Request) {
  const origin = getTrustedBrowserOrigin(request);
  if (request.headers.get("origin") && !origin) return new NextResponse(null, { status: 403 });
  const response = new NextResponse(null, { status: 204 });
  if (origin) {
    response.headers.set("access-control-allow-origin", origin);
    response.headers.set("access-control-allow-credentials", "true");
    response.headers.set("access-control-allow-methods", "GET,POST,PUT,DELETE,OPTIONS");
    response.headers.set("access-control-allow-headers", "content-type,x-wira-csrf");
    response.headers.set("access-control-max-age", "600");
    response.headers.set("vary", "Origin");
  }
  return response;
}
