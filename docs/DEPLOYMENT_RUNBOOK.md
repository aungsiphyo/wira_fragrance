# Deployment Runbook

This runbook is for the Wira Fragrance Render web service and the isolated Neon development project. Do not use it to change a production resource without explicit approval.

## Render service review

In Render, open the `Wira Fragrance` Web Service and verify:

1. Repository: `aungsiphyo/wira_fragrance`.
2. Branch: `main`.
3. Deployed commit: review against the approved local checkpoint before testing.
4. Runtime: use Node.js `24.22.1` from `.node-version` (or set Render `NODE_VERSION=24.22.1`). The current `files-sdk` requires Node 22+, and the package engine is intentionally bounded below Node 25 for repeatability.
5. Build command: `npm run build`.
6. Start command: `npm run start`.
7. Health check path: `/api/health`.
8. `DEPLOYMENT_ENV=staging` is used for the current non-production Render service. A production service must use a separate approved Neon project/branch, Object Storage credentials, Telegram webhook/menu, `APP_URL` and admin configuration.
9. Environment values are present by name, without copying them into chat or logs. Run `npm run env:production-check` only with the intended production environment loaded; it never prints values.
10. Service logs contain no tokens, connection strings, Telegram initData or receipt contents.

The public health URL is:

```text
https://wira-fragrance.onrender.com/api/health
```

## Environment names

Set the pooled runtime database URL as `DATABASE_URL`. Keep the direct Neon connection as `DATABASE_URL_UNPOOLED` and map it to `DIRECT_URL` for Prisma CLI commands. Also configure `DEPLOYMENT_ENV`, a random `SCHEDULER_SECRET`, the Telegram/session/admin values and the four private Neon Object Storage variables listed in `.env.example`.

`APP_URL` must be the Render HTTPS origin with no tunnel URL. After an intentional URL change, run the existing Telegram webhook and menu setup scripts from a trusted development shell, then verify with the read-only webhook-info command. Do not place bot tokens in build logs.

## Safe migration procedure

```bash
set -a; . ./.env.local; set +a
DIRECT_URL="$DATABASE_URL_UNPOOLED" npx prisma migrate status
DIRECT_URL="$DATABASE_URL_UNPOOLED" npx prisma migrate deploy
```

Review the migration name and target project/branch first. Never run `prisma migrate reset` against a shared or production database. Run the seed only when the reviewed seed behavior is appropriate for the development branch.

If the direct Neon endpoint returns a transient `P1001`, or Prisma cannot acquire its advisory lock (`P1002`), stop and retry after confirming the branch and host. Do not silently point migrations at another project or terminate an unknown database session. The Phase 5.1 development migration was applied through the pooled endpoint after the direct endpoint was unstable; production release requires a successful direct migration check and a stable advisory-lock acquisition.

## Post-deploy smoke checks

```bash
curl -fsS https://wira-fragrance.onrender.com/api/health
npm run telegram:webhook-info
```

Then manually verify `/start`, `/myid`, the Shop menu, Mini App authentication, customer cart recovery and the allowlisted Admin Mini App. Do not enable live payment until owner acceptance and backup/retention decisions are complete.

## Scheduled worker preparation

The application exposes `POST /api/internal/worker`, protected by `Authorization: Bearer $SCHEDULER_SECRET`. It claims due notification jobs with a five-minute lease, retries failed delivery with bounded backoff, and reconciles only expired unpaid/rejected reservations. It does not release payment-review orders.

After owner approval, create a separate Render Cron Job using the same repository and environment, command `npm run worker:run`, and a five-minute UTC schedule. Keep the cron environment isolated from production until the staging runbook passes. Render Cron Jobs are a separately billed service; do not create one as part of this phase.

Render currently documents a $1 minimum monthly charge per Cron Job service. Its smallest Cron plan is listed at $0.00016 per active minute; a one-minute run every five minutes for a 30-day month is approximately $1.38 before any workspace/bandwidth charges, while shorter runs still hit the $1 minimum. See the [Render Cron Job documentation](https://render.com/docs/cronjobs) and [current pricing](https://render.com/pricing). Recheck pricing before activation.

Rollback is to disable the cron schedule, leave the outbox rows for manual retry, and deploy the previous approved application commit. Do not delete notification rows or reset reservations during a worker incident.
