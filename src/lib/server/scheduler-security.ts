import "server-only";

import { timingSafeEqual } from "node:crypto";

function constantTimeEqual(expected: string, actual: string) {
  const expectedBytes = Buffer.from(expected);
  const actualBytes = Buffer.from(actual);
  return expectedBytes.length === actualBytes.length && timingSafeEqual(expectedBytes, actualBytes);
}

export function hasValidSchedulerSecret(request: Request, expectedSecret: string) {
  const authorization = request.headers.get("authorization");
  const bearer = authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length).trim() : "";
  const presented = bearer || request.headers.get("x-wira-scheduler-secret")?.trim() || "";
  return presented.length > 0 && constantTimeEqual(expectedSecret, presented);
}
