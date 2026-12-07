import "server-only";

import { getAdminTelegramIds } from "@/lib/server/env";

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
