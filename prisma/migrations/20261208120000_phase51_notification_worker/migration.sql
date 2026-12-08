ALTER TYPE "NotificationState" ADD VALUE 'PROCESSING';

ALTER TABLE "Notification"
  ADD COLUMN "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "claimedAt" TIMESTAMP(3);

CREATE INDEX "Notification_state_nextAttemptAt_createdAt_idx"
  ON "Notification"("state", "nextAttemptAt", "createdAt");

CREATE INDEX "Notification_state_claimedAt_idx"
  ON "Notification"("state", "claimedAt");

DROP INDEX "Notification_state_updatedAt_idx";
