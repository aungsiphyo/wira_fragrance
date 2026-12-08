# Notification and Reservation Worker Runbook

Phase 5.1 adds a safe application endpoint but does not activate a scheduler.

## What it processes

`POST /api/internal/worker` runs two bounded jobs:

- Claims due `PENDING`/`FAILED` notification rows with fewer than three attempts.
- Reclaims stale notification leases after five minutes and uses bounded retry delays of 30 seconds, five minutes and 30 minutes.
- Reconciles expired `PENDING_PAYMENT` and `PAYMENT_REJECTED` orders in small serializable batches.
- Leaves `PAYMENT_REVIEW` and `PAYMENT_EXCEPTION` orders untouched because those states require manual review.

Each notification claim is conditional on the current row state, attempt count and lease timestamp. Two workers may run at the same time, but only one can claim a given row. Delivery is not exactly-once: Telegram can acknowledge a send while a database update fails, so the outbox remains auditable and retryable.

## Local smoke test

Use a non-production environment only:

```bash
set -a; . ./.env.local; set +a
DEPLOYMENT_ENV=development node scripts/run-scheduled-worker.mjs
```

The command prints only the HTTP status. It requires a locally configured `SCHEDULER_SECRET`; it does not print or persist the secret.

## Render staging preparation

After the owner approves a scheduler and Render access is available:

1. Configure `SCHEDULER_SECRET` in the staging service and the Cron Job without copying it into source control.
2. Set `APP_URL` to the staging HTTPS origin and verify `/api/health`.
3. Create a separate Render Cron Job using `npm run worker:run` on a five-minute UTC schedule.
4. Trigger one staging run and confirm the response is successful, notification rows move to `SENT` or bounded `FAILED`, and expired unpaid reservations are released.
5. Confirm a `PAYMENT_REVIEW` order is not released.
6. Remove the cron or disable its schedule if any run returns non-2xx or the database is unavailable.

No cron resource, production scheduler, or production secret was created in Phase 5.1.

## Incident and rollback

If the worker returns 503, inspect generic application logs and Neon availability without printing secrets, receipt contents or Telegram data. Disable the schedule first. The admin dashboard can retry a failed notification after the database is healthy. Do not manually delete outbox rows, force a payment state, or reset reservations. Resume only after a staging run succeeds.
