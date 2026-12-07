import "server-only";

import { hasValidSameOrigin } from "@/lib/server/request-security";
import { hasValidCsrfToken } from "@/lib/server/csrf";

export function hasValidCartMutation(request: Request, telegramUserId: bigint) {
  return hasValidSameOrigin(request) || hasValidCsrfToken(request.headers.get("x-wira-csrf"), telegramUserId);
}
