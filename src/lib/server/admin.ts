import "server-only";

import { getAdminTelegramIds } from "@/lib/server/env";
import { requireSession } from "@/lib/server/session";

export function isAdminTelegramId(telegramUserId: bigint | number | string) {
  try {
    const candidate = BigInt(telegramUserId);
    return getAdminTelegramIds().some((id) => {
      try {
        return BigInt(id) === candidate;
      } catch {
        return false;
      }
    });
  } catch {
    return false;
  }
}

export function assertAdminTelegramId(telegramUserId: bigint | number | string) {
  if (!isAdminTelegramId(telegramUserId)) {
    throw new Error("Admin authorization required");
  }
}

export async function requireAdminSession() {
  const session = await requireSession();
  assertAdminTelegramId(session.telegramUserId);
  return session;
}
