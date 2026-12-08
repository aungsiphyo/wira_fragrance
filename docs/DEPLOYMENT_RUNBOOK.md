# Deployment Runbook

This runbook is for the Wira Fragrance Render web service and the isolated Neon development project. Do not use it to change a production resource without explicit approval.

## Render service review

In Render, open the `Wira Fragrance` Web Service and verify:

1. Repository: `aungsiphyo/wira_fragrance`.
2. Branch: `main`.
3. Deployed commit: review against the approved local checkpoint before testing.
4. Runtime: Node.js 22 or newer. The current `files-sdk` requires Node 22+.
5. Build command: `npm run build`.
6. Start command: `npm run start`.
7. Health check path: `/api/health`.
8. Environment values are present by name, without copying them into chat or logs.
9. Service logs contain no tokens, connection strings, Telegram initData or receipt contents.

The public health URL is:

```text
https://wira-fragrance.onrender.com/api/health
```

## Environment names

Set the pooled runtime database URL as `DATABASE_URL`. Keep the direct Neon connection as `DATABASE_URL_UNPOOLED` and, when Prisma CLI commands are run, map it to `DIRECT_URL`. Also configure the Telegram/session/admin values and the four private Neon Object Storage variables listed in `.env.example`.

`APP_URL` must be the Render HTTPS origin with no tunnel URL. After an intentional URL change, run the existing Telegram webhook and menu setup scripts from a trusted development shell, then verify with the read-only webhook-info command. Do not place bot tokens in build logs.

## Safe migration procedure

```bash
set -a; . ./.env.local; set +a
DIRECT_URL="$DATABASE_URL_UNPOOLED" npx prisma migrate status
DIRECT_URL="$DATABASE_URL_UNPOOLED" npx prisma migrate deploy
```

Review the migration name and target project/branch first. Never run `prisma migrate reset` against a shared or production database. Run the seed only when the reviewed seed behavior is appropriate for the development branch.

## Post-deploy smoke checks

```bash
curl -fsS https://wira-fragrance.onrender.com/api/health
npm run telegram:webhook-info
```

Then manually verify `/start`, `/myid`, the Shop menu, Mini App authentication, customer cart recovery and the allowlisted Admin Mini App. Do not enable live payment until owner acceptance and backup/retention decisions are complete.
