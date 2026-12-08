# Backup and Recovery Runbook

This is a preparation document. No production backup or restore was executed during Phase 4.2.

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
