# Phase 5.1.1 — Staging Deployment Preparation & Final Production Release Gates

Date: 2026-12-08

Status: **Partially Passed — release blocked**

This phase prepared the existing Render service for staging review and completed the safe local checks available from this workspace. No new Render service, Cron Job, production Neon project, production bucket, production bot, real payment or customer transaction was created. No push or deployment was performed for this phase.

## Checkpoint

The Phase 5.1 working tree was reviewed for scope, credentials, private assets, migration files, worker code and documentation. The requested checkpoint commit is recorded below after the local commit is created:

```text
abfe100 chore: prepare Phase 5.1 production readiness controls
chore: prepare Phase 5.1 production readiness controls
```

The preceding Phase 4.2 checkpoint is `b69a7db` (`test: complete Phase 4.2 integration and staging verification`). The current branch is `main`; the Render deployment revision cannot be inferred from GitHub or an HTTP 200 response.

## Render staging readiness

Render dashboard access was not available from this workspace, so these deployment facts could not be independently verified:

- connected Render repository and branch;
- deployed commit and deploy history;
- auto-deploy setting;
- Node runtime, service plan, environment values and logs;
- build/start commands and health-check configuration.

The repository-side staging contract is:

| Setting | Required value |
| --- | --- |
| Repository | `aungsiphyo/wira_fragrance` |
| Deployment branch | `main`, unless the owner chooses a dedicated staging branch |
| Node version | `24.22.1` from `.node-version` or `NODE_VERSION=24.22.1` |
| Build command | `npm run build` |
| Start command | `npm run start` |
| Health check | `/api/health` |
| Deployment identity | `DEPLOYMENT_ENV=staging` |
| Runtime database | staging/development pooled `DATABASE_URL` |
| Migration database | matching direct `DATABASE_URL_UNPOOLED` mapped to `DIRECT_URL` only for migration commands |
| Payment state | `paymentEnabled=false`; development simulation only in the isolated development environment |

`NODE_ENV=production` is the normal Next.js deployment mode and must not be used as the application environment switch. Business-operation guards use `DEPLOYMENT_ENV`, so staging must remain `staging` and production must be explicitly `production`.

Required environment variable names are documented without values in [`.env.example`](../.env.example). The staging dashboard review must confirm `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `DIRECT_URL` mapping, Telegram/session/admin values, `APP_URL`, `DEPLOYMENT_ENV`, `SCHEDULER_SECRET`, and the four private Neon Object Storage variables. `ADMIN_CHAT_ID` remains supported; `ADMIN_CHAT_IDS` is the comma-separated multi-recipient setting.

Before any staging deploy, verify the target project and branch, then run the reviewed migration procedure in [the deployment runbook](./DEPLOYMENT_RUNBOOK.md). Do not run `prisma migrate reset`, seed against production, or copy values into chat/logs. After explicit deployment approval, verify the deployed commit in Render before acceptance testing; health success alone is insufficient.

## Neon direct connection reliability

Target: `wira-fragrance-dev`, project `fancy-sun-05126977`, branch `production`, region `aws-ap-southeast-1`. This is the dedicated development database; no production resource was modified.

Bounded diagnostics performed without printing connection strings:

- Direct Neon DNS/TLS: passed, approximately 987 ms.
- Pooled Neon DNS/TLS: passed, approximately 1,646 ms.
- Direct `prisma migrate status`: passed 3/3 attempts, each reporting schema up to date, with elapsed times of approximately 14–18 seconds.
- Earlier Phase 5.1 diagnostics recorded intermittent `P1001` endpoint/schema-engine failures and a `P1002` advisory-lock timeout during a no-op direct deploy. No repeated migration loop was run during this phase.

The current evidence shows the endpoint is reachable and migration history is consistent, but it does not establish that direct advisory-lock acquisition is reliable under every Neon wake-up/network condition. Prisma remains configured with pooled `DATABASE_URL` for runtime and `DIRECT_URL` for migrations. Do not permanently switch migrations to the pooled URL because of a transient direct failure. A successful staging `migrate deploy` with captured Render/Neon operator evidence is still required before production release.

The previously repaired stale rolled-back `_prisma_migrations` metadata row was verified in Phase 5.1; the repair did not reset or delete application data. The current migration status remains up to date.

## Isolated concurrency verification

The disposable Neon branch concurrency run from Phase 5.1 reached the 180-second test timeout and was not counted as a pass. The temporary branch, rows, receipts and objects were cleaned up. This phase did not repeat destructive work against the shared development branch.

The local fallback was unavailable: Docker is installed but its daemon is not running, and local `psql`, `pg_dump` and `pg_restore` tools are unavailable. SQLite was not used. Therefore the following remain unpassed:

- last-unit competition and inventory invariants;
- same/different idempotency-key races;
- dual administrator approval;
- reservation expiry and receipt-submission race;
- stock correction race;
- overlapping notification workers.

No concurrency safety claim is made until the suite passes on an authorized disposable PostgreSQL environment.

## Notification worker

The implementation and local tests cover:

- exact scheduler-secret authentication with constant-time comparison;
- rejection of missing and incorrect credentials;
- bounded notification batches;
- five-minute notification leases and stale-lease recovery;
- three-attempt retry limits with bounded backoff;
- independent recipient delivery failure handling;
- reservation reconciliation limited to `PENDING_PAYMENT` and `PAYMENT_REJECTED`;
- protection of `PAYMENT_REVIEW` and `PAYMENT_EXCEPTION` orders.

The route is `POST /api/internal/worker` and the runner is `npm run worker:run`. Worker route/authentication tests passed locally. No staging worker run was performed because the deployed revision and Render environment are not verified, and no paid scheduler was created.

Future Render Cron Job configuration, after approval, is:

```text
Command:  npm run worker:run
Schedule: */5 * * * *   (UTC)
```

Render states that Cron Jobs use UTC schedules, are billed by active runtime, and have a minimum monthly charge of $1 per Cron Job service. The current Render pricing table lists the smallest Cron plan at $0.00016/minute. At one minute per run every five minutes for a 30-day month, the compute estimate is about $1.38; shorter runs still incur the $1 minimum. No charge is incurred because the Cron Job was not created. See [Render Cron Jobs](https://render.com/docs/cronjobs) and [Render pricing](https://render.com/pricing).

The worker is at-least-once, not exactly-once: a Telegram acknowledgement followed by a database-update failure can result in a retry. Outbox state, leases and audit history remain authoritative.

## Backup and restore

No backup or restore was run against the active development branch or any production resource. A safe restore drill was blocked by the unavailable local PostgreSQL tools/daemon and the lack of an authorized isolated restore target. The existing [backup runbook](./BACKUP_RECOVERY.md) requires a direct encrypted PostgreSQL backup, restore into a new disposable branch/database, migration and relationship checks, then separate private Object Storage verification.

Database backup coverage does not automatically prove recovery of catalog images, merchant QR images or private payment receipts. These objects need a separate encrypted export/retention decision and an isolated authenticated-download/unauthorized-access test. The Phase 4.2 private `uploads` bucket access test passed previously; it is not a restore drill.

## Dependency security review

`npm audit --omit=dev` returned exit code 1 with four high vulnerability instances across two distinct transitive packages:

| Package | Installed version | Advisory | Dependency path | Reachability and remediation |
| --- | --- | --- | --- | --- |
| `deepmerge-ts` | `7.1.5` | npm `1145093`; recursive-object graph stack exhaustion, corresponding to the reported `GHSA-ggr8-5vv4-36mx` | `@prisma/client@6.19.3` → `prisma@6.19.3` → `@prisma/config@6.19.3` → `deepmerge-ts` | Used by Prisma configuration/tooling, not imported by application request handlers. Patched package line is `8.0.0`, but the available npm automatic fix is the unsafe major Prisma change below. |
| `effect` | `3.21.0` | npm `1248071`; `Schema.TemplateLiteral` compiled-regex ReDoS, corresponding to the reported `GHSA-7589-6fvf-x4pw` | `@prisma/client@6.19.3` → `prisma@6.19.3` → `@prisma/config@6.19.3` → `effect` | Used by Prisma configuration/tooling, not imported by application request handlers. Patched package line is `3.22.1`, but it is not independently validated with Prisma 6.19.3. |

`npm audit fix --force` was not run. npm proposes `prisma@6.12.0`, which is an unsafe major downgrade from the approved `6.19.3` line. No override or dependency relocation was applied because Prisma Client generation, build and migration compatibility would need a controlled test. These remain release-review blockers until a safe patched Prisma release or an approved risk exception is available.

## Historical credential review

The redacted history scan found no tracked `.env`, `.env.local`, `.neon`, private-key, database-URL, Neon Object Storage secret or AWS secret file/value. Current real environment files remain ignored and `.env.example` contains placeholders only.

However, two early commits (`4fefbf8` and `1cfaf76`, both on 2026-12-07) contained a format-valid Telegram bot-token-shaped value in the tracked `.env.example`. The value was not displayed. The scan cannot prove whether it was synthetic or live, so it must be treated as potentially exposed. The earlier Telegram token revocation and replacement are therefore required security actions and must remain in force. No working credential was rotated in this phase.

The current branch has no ahead/behind divergence from the `origin/main` tracking ref at review. This does not prove which revision Render has deployed. No history rewrite or force-push was performed. Before production credentials are introduced, obtain approval for a filter-repo/BFG-style cleanup, coordinate a force-push with every clone/branch owner, and rotate any credential that ever appeared in history; do not execute that plan as part of this phase.

## Staging acceptance plan

No manual owner or customer acceptance was claimed. After the deployed commit is verified, use only disposable test data and the development payment simulation:

1. Developer admin and shop owner admin each run `/start`, `/myid`, `/admin_test`, open `/admin`, review the same test order and receive the relevant notifications.
2. A customer browses the five approved products, changes a persistent cart, creates a `WF-TEST-*` order, uploads a synthetic receipt, confirms `PAYMENT_REVIEW`, tests Telegram receipt fallback and verifies order recovery.
3. One admin approves the simulated payment; the second repeats the stale action. The second action must be idempotent, no duplicate inventory deduction may occur, and the acting administrator must be recorded.
4. Admins create an inactive disposable product, edit metadata, upload/replace an image, restock it with a reason and clean it up. Do not overwrite real products or owner-managed stock.
5. An ordinary customer must be denied `/admin`, cross-user order access, private receipt access and the worker endpoint without its scheduler secret.
6. Run one staging worker execution and confirm failed notifications can be retried, eligible unpaid reservations expire, and payment-review/exception orders remain protected.

Keep live payment disabled. Do not call a test “passed” without the relevant Telegram user, owner or staging evidence.

## Performance evidence

Fresh full staging benchmarks were not possible without verified Render dashboard/deployed-revision access. Reused Phase 4.2 low-volume evidence is five samples per public endpoint:

- public health: approximately 0.88–1.31 seconds;
- public catalog: approximately 0.88–2.43 seconds;
- public product detail: approximately 0.89–3.70 seconds;
- local health: approximately 0.003–0.036 seconds;
- local catalog: approximately 2.83–8.01 seconds;
- local product detail: approximately 0.55–1.64 seconds.

Warm median/p95, authenticated cart mutations, checkout, order history, admin dashboard, receipt upload and worker runtime were not measured in this phase. The public health endpoint returned HTTP 200 after a cold-start retry, but that does not identify the deployed commit or separate Render, Neon and Object Storage latency. No hosting upgrade was made.

## Production isolation and current cost plan

Before production:

- create a separate Neon production project/branch in the approved Singapore region;
- create a separate private production `uploads` bucket and credentials;
- use a separate production Telegram bot, webhook secret, menu URL and bot token;
- use a separate Render production service or an explicitly approved isolated environment;
- run migrations with the direct production connection only after target verification;
- keep `paymentEnabled=false` until owner acceptance, backup/restore, concurrency, payment and retention approvals are complete;
- set `DEPLOYMENT_ENV=production` only in the approved production service and run `npm run env:production-check` before enabling customer traffic;
- activate the worker only after staging worker evidence and monitoring/rollback ownership are accepted.

Do not copy development users, receipts, merchant QR objects or test settings into production. The existing Render service can remain staging; simultaneous staging and production requires a separate service/environment to prevent webhook, URL, database and storage cross-wiring.

Current provider references show Neon Free at 100 projects, 1 GB database storage per project, 100 CU-hours per project/month, 10 branches, 5 GB egress and 5 GB Object Storage per project. Render Free web services are available but have limitations and are not recommended for live production; the existing web service is suitable for staging smoke tests. The future five-minute Cron Job has the estimated cost above. No paid service was provisioned. Recheck both providers at release time because plan limits and prices can change. Sources: [Neon Free plan limits](https://neon.com/blog/neon-free-plan-1-gb-per-project), [Render free services](https://render.com/docs/free), [Render pricing](https://render.com/pricing).

## Owner approvals still required

- actual stock quantities for every product;
- exact YSL Y concentration/variant;
- permission to use each bottle image;
- KBZPay QR and merchant account details;
- delivery coverage and charges;
- pickup availability;
- reservation duration;
- cancellation and refund policy;
- payment-exception procedure;
- receipt retention and deletion policy.

No business policy or owner-managed value was invented or overwritten.

## Verification results

| Check | Result |
| --- | --- |
| `npm run lint` | Passed |
| `npm run typecheck` | Passed |
| `npm test` | Passed: 42 tests; 3 optional database integration tests skipped by default |
| `npm run build` | Passed with Next.js 16.5.0/Turbopack |
| `npm run db:validate` | Passed |
| Prisma migration status | Passed: current direct bounded check 3/3 up to date |
| Development seed | Passed earlier; zero new products and existing catalog preserved |
| Production environment safety test | Passed with non-secret placeholder inputs; no real values printed |
| Worker authentication/concurrency unit tests | Passed |
| `npm audit --omit=dev` | Failed release gate: four high instances across two transitive packages |
| Isolated PostgreSQL concurrency suite | Blocked by prior disposable Neon timeout; not counted as passed |
| Backup/restore drill | Blocked: no isolated PostgreSQL restore target/tools available |
| Live staging worker and owner acceptance | Not run: Render dashboard/deployed revision and owner participation unavailable |

## Modified files

- Application/runtime: `src/lib/server/env.ts`, `admin-service.ts`, `notifications.ts`, `orders.ts`, `payment.ts`, `reservations.ts`, `scheduler-security.ts`, and `src/app/api/internal/worker/route.ts`.
- Database: `prisma/schema.prisma`, `prisma/seed.ts`, and `prisma/migrations/20261208120000_phase51_notification_worker/migration.sql`.
- Scripts/configuration: `.node-version`, `.env.example`, `package.json`, `package-lock.json`, `scripts/run-scheduled-worker.mjs`, `scripts/validate-production-env.mjs`, and the existing development safety scripts.
- Tests: environment/payment regressions plus notification, scheduler, worker-route and isolated concurrency coverage.
- Documentation: `README.md`, `docs/TASKS.md`, `docs/PHASE_5_1_REPORT.md`, `docs/DEPLOYMENT_RUNBOOK.md`, `docs/NOTIFICATION_WORKER_RUNBOOK.md`, `docs/PRODUCTION_RELEASE_CHECKLIST.md`, `docs/BACKUP_RECOVERY.md`, `docs/OWNER_ACCEPTANCE_TEST.md`, and `docs/SYSTEM_DESIGN.md`.

## Release decision

**Partially Passed — do not release production.** The code, safeguards, local regression suite, migration status, worker authentication and documentation are prepared. Release remains blocked by unverified Render deployment configuration/revision, unstable direct migration history requiring staging evidence, unpassed isolated PostgreSQL concurrency, missing restore drill, unresolved high transitive Prisma/config advisories, historical token-shaped data requiring an approved history-cleanup decision, and owner acceptance/production isolation approvals.

Suggested next action: obtain Render dashboard access and explicit deployment approval, verify the approved checkpoint revision on staging, then run the staging worker, restore rehearsal, concurrency suite and owner acceptance in that order. Do not start Phase 5.2.
