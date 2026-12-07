# MVP Development Plan
One-day prototype is a goal, not a production-readiness guarantee. Complete one phase at a time. Mark only checks actually run and passed. Update progress and blockers at each stop.

## Phase 0 — Foundation (start here)
- [x] Inspect repository and docs; scaffold Next.js App Router + TypeScript + Tailwind if empty; preserve existing code otherwise.
- [x] Add compatible stable Prisma, grammY, Zod, shadcn/ui primitives, Lucide; optional Zustand only when needed; lock dependencies.
- [x] Configure lint, typecheck, test scripts, env template, .gitignore; server-only DB/env utilities and health endpoint.
- [x] Define Prisma schema/migration for core logical model, constraints and indexes; explicit development seed with 10–15 placeholder products, never real payment settings.
- [x] Establish theme tokens and minimal app shell; no catalog/checkout implementation yet.
- [x] Run lint/typecheck/tests/build. Run schema validation; apply migrations/seed only to explicitly configured development DB. If credentials absent, leave a clear command and blocker.
- [x] Document how to run locally; propose commit `chore: bootstrap Wira Fragrance MVP`.

### Phase 0 verification

- Schema validation and Prisma Client generation passed with placeholder connection values.
- Development migration and seed were not applied because no development PostgreSQL credentials were provided; do not point them at production.
- Lint, typecheck, tests and production build are run at the Phase 0 handoff and recorded in the task report.

## Phase 0.1 — Neon development setup

- [x] Read project documentation and installed Neon / Neon Object Storage skills.
- [x] Confirm authenticated Neon account and select isolated `wira-fragrance-dev` project in `aws-ap-southeast-1` on the free plan.
- [x] Link the `production` branch and pull Neon database and Object Storage environment variables without printing values.
- [x] Preserve the existing private `uploads` bucket configuration and deploy it to the development branch.
- [x] Verify `.env.local` and `.neon` are excluded from Git.
- [x] Apply the initial Prisma migration to the development database.
- [x] Run the existing development seed and verify ten inactive fictional products.
- [x] Verify application tables, indexes, check constraints, partial active-order uniqueness, and migration status.
- [x] Verify Prisma connectivity through the existing server-only database utility in a Next server runtime.
- [x] Test private Object Storage upload, list, read, anonymous access denial, and deletion; no temporary object remains.
- [x] Add Files SDK and required AWS S3 peer dependencies without changing existing framework major versions.
- [x] Initialize Git, review staged files for secrets, and create the Phase 0.1 commit.

### Phase 0.1 verification

- Neon project: `wira-fragrance-dev` (`fancy-sun-05126977`), branch `production`, region `aws-ap-southeast-1`.
- Database migration: `20261207120000_init` applied; `prisma migrate status` reports the database is up to date.
- Database contents: 15 application tables, 44 indexes, reviewed stock/money/quantity constraints, and 10 inactive fictional sample products.
- Object Storage: `uploads` is private; upload/read/list/403/delete verification passed.
- No production resources, payment credentials, merchant settings, or real product data were changed.

## Phase 1 — Telegram identity and entry
- [ ] Telegram Mini App SDK integration, server-side signature/freshness validation, session and authorization, admin allowlist.
- [ ] grammY webhook secret check, update dedupe, `/start`, menu and shop button; protected admin entry.
- [ ] Auth/security tests (forged/stale initData, other user's identity, unauthorized admin, invalid webhook secret).
- [ ] Test on actual Telegram if credentials/HTTPS available; document otherwise.

## Phase 2 — Catalog and persistent cart
- [ ] Catalog and detail pages with design tokens and Myanmar copy; direct add, quantity stepper, sticky cart, sold-out/empty/error states.
- [ ] Cart read/update API and authoritative totals; server-persisted cart/draft, hydration and reload recovery.
- [ ] Product admin CRUD/activate, stock adjustment with audit; no destructive product delete.
- [ ] Test quantity limits, price change, slow network, narrow viewport, cart persistence.

## Phase 3 — Checkout and stock reservation
- [ ] Configured delivery/pickup, draft persistence, server-calculated fee and order snapshots.
- [ ] Atomic checkout, idempotency, per-user active order rule, stock locking/constraints, expiry and cancellation; resume pending order.
- [ ] Tests for competing final unit, repeated checkout, expired reserve, price changes and authorization; must pass before payment work.

## Phase 4 — KBZPay and receipts
- [ ] Configurable real merchant account/QR with safe missing-config state, copy controls, payment page, upload preview.
- [ ] Mini App and bot receipt fallback using same order service, ownership checks, file validation, receipt references, dedupe and notification/retry path.
- [ ] Admin review queue and bot approve/reject workflow with unique verified transaction reference, audit and atomic stock finalization. Late receipt exception handling.
- [ ] Customer order history/status and notifications, admin fulfillment updates.
- [ ] Test reload/app switching, screenshot from both paths, failed Telegram send, expired/rejected receipt, duplicate approval and duplicate transaction ID. No simulated approval treated as real payment.

## Phase 5 — QA and deployment
- [ ] Lint, typecheck, tests, build and integration suite with separate test DB; verify all SRS acceptance criteria.
- [ ] Render service, reviewed migrations, environment setup, BotFather URL and webhook; no deploy without user authorization/config.
- [ ] Verify real device, owner bot receipt, actual account details, safe private receipt handling, backup/restore, fulfillment rules, admin access.
- [ ] Resolve release blockers; free hosting cold start and retention limitations communicated. Production release only after owner approval and end-to-end testing.

## Out of scope until MVP passes
AWS, Docker, separate backend, multi-size products, marketing campaigns, loyalty, advanced analytics, automated KBZPay integration, external delivery integration, complex dashboards.
