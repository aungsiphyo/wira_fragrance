import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getEnv } from "@/lib/server/env";

const SESSION_COOKIE = "wira_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

function encode(value: string) {
  return Buffer.from(value).toString("base64url");
}

function sign(payload: string) {
  return createHmac("sha256", getEnv().SESSION_SECRET).update(payload).digest("base64url");
}

export function createSessionToken(telegramUserId: bigint, nowSeconds = Math.floor(Date.now() / 1000)) {
  const payload = encode(JSON.stringify({ sub: telegramUserId.toString(), exp: nowSeconds + SESSION_TTL_SECONDS }));
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined, nowSeconds = Math.floor(Date.now() / 1000)) {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = sign(payload);
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { sub: string; exp: number };
    if (!/^\d+$/.test(parsed.sub) || !Number.isSafeInteger(parsed.exp) || parsed.exp <= nowSeconds) return null;
    return { telegramUserId: BigInt(parsed.sub), expiresAt: parsed.exp };
  } catch {
    return null;
  }
}

export async function setSessionCookie(telegramUserId: bigint) {
  (await cookies()).set(SESSION_COOKIE, createSessionToken(telegramUserId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function getSession() {
  return verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
}

export async function requireSession() {
  const session = await getSession();
  if (!session) throw new Error("Authentication required");
  return session;
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}

export { SESSION_COOKIE };
