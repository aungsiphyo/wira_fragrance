# Backup and Recovery Runbook

This is a preparation document. No production backup or restore was executed during Phase 5.1.

## Database

The Neon project is the source of truth for users, catalog, carts, orders, payments, receipts metadata, inventory and audit history. Before production enablement:

1. Confirm Neon restore/PITR retention for the selected plan.
2. Record the project, branch and migration status in a private operator log.
3. Take an encrypted logical backup from an approved environment using a direct connection. Do not paste the connection string into shell history or chat.

Example operator command:

```bash
set -a; . ./.env.local; set +a
PGPASSWORD='use-a-secure-secret-input-method' pg_dump \
  --dbname="$DATABASE_URL_UNPOOLED" \
  --format=custom \
  --file="wira-fragrance-$(date +%Y%m%d).dump"
```

Prefer a secret manager or an interactive password mechanism for real operations; do not commit dump files. Validate backups by inspecting metadata in an isolated environment, never by restoring over the live branch.

## Object Storage

The `uploads` bucket is private and branches with the Neon project. Receipt and catalog object keys are referenced by database rows. A database-only restore is incomplete if the corresponding object data is unavailable. Before production:

- define an approved retention/export process for private objects;
- document whether old receipts are deleted, retained or legally held;
- test authenticated download and unauthorized access in an isolated branch/bucket;
- keep object exports encrypted and out of Git.

## Recovery principles

- Do not reset or recreate the shared branch as a recovery shortcut.
- Restore into a new disposable branch first when the Neon plan permits it.
- Compare migration status, row counts, active catalog, inventory totals, payment states and object availability before cutover.
- Preserve audit history and order price snapshots.
- After recovery, verify Telegram webhook health and the `/api/health` endpoint without exposing secrets.

## Plan and retention limitations

The linked development project is isolated from any future production project. Before production enablement, create a separate production Neon project and private `uploads` bucket rather than copying development customer, payment or receipt data. The current Neon Free reference lists 100 projects, 1 GB database storage per project, 100 CU-hours per project/month, 10 branches, 5 GB egress and 5 GB Object Storage per project; recheck the selected plan’s actual restore/monitoring retention at release time. See [Neon’s current Free-plan reference](https://neon.com/blog/neon-free-plan-1-gb-per-project).

The Render web service is suitable for staging smoke tests, but a free instance can cold-start and its log retention is limited. Keep the database and private object storage authoritative; do not treat Render’s local filesystem or logs as a backup. A production backup approval must cover both PostgreSQL and private objects, with an isolated restore drill before live payment is enabled.
