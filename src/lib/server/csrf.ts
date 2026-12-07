import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { getEnv } from "@/lib/server/env";

function digest(value: string) {
  return createHmac("sha256", getEnv().SESSION_SECRET).update(value).digest("base64url");
}

export function createCsrfToken(telegramUserId: bigint) {
  return digest(`cart:${telegramUserId.toString()}`);
}

export function hasValidCsrfToken(token: string | null, telegramUserId: bigint) {
  if (!token) return false;
  const expected = createCsrfToken(telegramUserId);
  const left = Buffer.from(token);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}
