import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { getEnv } from "@/lib/server/env";

export type TelegramInitUser = {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
};

export type ValidTelegramInitData = {
  user: TelegramInitUser;
  authDate: number;
};

function hexDigest(key: Buffer | string, value: string) {
  return createHmac("sha256", key).update(value).digest("hex");
}

function safeEqualHex(left: string, right: string) {
  const leftBuffer = Buffer.from(left, "hex");
  const rightBuffer = Buffer.from(right, "hex");
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export function validateTelegramInitData(rawInitData: string, nowSeconds = Math.floor(Date.now() / 1000)): ValidTelegramInitData {
  if (!rawInitData || rawInitData.length > 4096) throw new Error("Malformed Telegram initData");
  const params = new URLSearchParams(rawInitData);
  const providedHash = params.get("hash");
  const authDateValue = params.get("auth_date");
  const userValue = params.get("user");
  if (!providedHash || !/^[a-f0-9]{64}$/i.test(providedHash) || !authDateValue || !userValue) {
    throw new Error("Malformed Telegram initData");
  }

  const authDate = Number(authDateValue);
  if (!Number.isSafeInteger(authDate) || authDate <= 0 || nowSeconds - authDate > getEnv().TELEGRAM_AUTH_MAX_AGE_SECONDS || authDate - nowSeconds > 60) {
    throw new Error("Expired Telegram initData");
  }

  const dataCheckString = [...params.entries()]
    .filter(([key]) => key !== "hash")
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
  const secretKey = createHmac("sha256", "WebAppData").update(getEnv().TELEGRAM_BOT_TOKEN).digest();
  const expectedHash = hexDigest(secretKey, dataCheckString);
  if (!safeEqualHex(expectedHash, providedHash)) throw new Error("Invalid Telegram initData signature");

  let user: TelegramInitUser;
  try {
    user = JSON.parse(userValue) as TelegramInitUser;
  } catch {
    throw new Error("Malformed Telegram user");
  }
  if (!Number.isSafeInteger(user.id) || user.id <= 0 || typeof user.first_name !== "string" || user.first_name.length === 0) {
    throw new Error("Malformed Telegram user");
  }
  return { user, authDate };
}
