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
- [x] Telegram Mini App SDK integration, server-side signature/freshness validation, signed HttpOnly session and authorization utilities, admin allowlist.
- [x] grammY webhook secret check, retryable update dedupe, `/start`, `/help`, `/myid`, menu and Shop button; protected admin test command.
- [x] Auth/security tests for forged/stale/malformed initData, tampered identity, session expiry, unauthorized admin, invalid webhook secret, concurrent duplicate webhook processing and failed-update retry.
- [x] Test on actual Telegram with the development bot and temporary HTTPS URL: `/start`, `/myid`, Mini App authentication, admin test notification, and Neon user persistence all passed.

### Phase 1 verification

- Telegram authentication is server-side only: raw `Telegram.WebApp.initData` is HMAC-SHA256 validated with constant-time comparison and bounded `auth_date`; `initDataUnsafe` is not used.
- Authenticated Telegram users are upserted by `BigInt` Telegram ID and receive a signed, HttpOnly, SameSite session cookie. Telegram's signed `initData` remains mandatory; a strict same-origin check is not applied because Telegram WebView requests may use a Telegram origin.
- Webhook requests require `X-Telegram-Bot-Api-Secret-Token`; `WebhookUpdate` unique IDs prevent concurrent duplicate processing, while failed updates return a retryable failure state.
- Local runtime verification passed for the health endpoint, malformed authentication (401), and a secret-authenticated webhook update (200). Manual Telegram verification also passed for `/start`, `/myid`, Mini App authentication, admin test notification, and Neon user persistence.
- Validation results: lint passed, strict typecheck passed, 6 automated tests passed, Prisma schema validation passed with the linked Neon direct-URL mapping, and production build passed.
- Security review: the reported Zod advisory was resolved with targeted `zod@4.6.7`; audit still reports separate transitive Prisma/config advisories that require a reviewed dependency decision.
- Phase 1 recovery: the dedicated `neondb_owner` password was rotated through the authenticated Neon CLI, PostgreSQL env values were refreshed without changing Object Storage variables, the new development bot passed `getMe`, and the ngrok webhook/menu configuration succeeded. Manual Telegram client and Neon user-persistence verification passed.
- Phase 1 runtime recovery: empty admin configuration is accepted for customer flows while invalid nonempty admin values are rejected; production readiness still requires admin IDs and chat configuration. The exact ngrok hostname is allowlisted, auth requests have a timeout and explicit failure states, and generated Next cache pressure was diagnosed.
- Phase 1 runtime fixes: Telegram WebView authentication no longer rejects valid signed `initData` because of its browser origin, and grammY is initialized with `bot.init()` before webhook updates are handled. The Next.js agent-upgrade notice is disabled explicitly.

## Phase 2 — Catalog and persistent cart
- [x] Catalog and detail pages with design tokens and Myanmar copy; direct add, quantity stepper, sticky cart, sold-out/empty/error states.
- [x] Cart read/update API and authoritative totals; server-persisted cart/draft, hydration and reload recovery.
- [ ] Product admin CRUD/activate, stock adjustment with audit; no destructive product delete.
- [x] Development-only catalog import script; previous fictional samples were removed or safely deactivated and the five approved products were imported in the isolated Neon development database.
- [x] Regression coverage for active catalog filtering, detail lookup, stock arithmetic, CSRF/session protection, and unauthenticated cart access.

### Phase 2 verification

- Catalog now contains exactly five active approved products with the supplied prices; Maison Margiela REPLICA and the previous fictional samples are not customer-visible. Newly created development records use 10 temporary units each because owner stock was not supplied.
- Product and cart endpoints use server-side Prisma queries, verified sessions, Zod quantity validation, serializable cart mutations with retry, and database-derived prices/totals.
- Cart reads reconcile inactive, sold-out, over-stocked, and price-changed stored items with user-visible warnings. The Phase 2 migration adds a nullable cart price snapshot; current database prices remain authoritative. Adding to cart does not reserve or reduce inventory.
- Lint, typecheck, tests, Prisma validation, and production build must pass before Phase 2 handoff. Real Android Telegram cart persistence remains a manual verification step.
- Product admin management, checkout, orders, stock reservations, payments, receipts, and deployment remain out of scope.
- Manual Android Telegram verification instructions are documented in README.md; persistence and stock-limit interaction remain owner-side retesting items for this handoff.

## Phase 2.1 — Actual catalog and UI refinement
- [x] Import exactly the five approved products, prices, note pyramids, Myanmar descriptions and research metadata; exclude REPLICA and the former fictional catalog.
- [x] Reconcile fictional sample cart items; delete samples without dependent history and deactivate samples with historical dependencies.
- [x] Add editable database fields for short description, display brand, volume, weather recommendations, marketed gender, research source and provisional identity status.
- [x] Refine the compact Myanmar-first storefront and product detail sections while preserving cart/auth/stock validation.
- [x] Add local square development bottle packshots, preserve replaceable image references, and document the required production usage approval.
- [x] Increase cart resilience for Neon cold-start latency with bounded transaction timeouts, transient retries and coalesced refresh requests.
- [x] Add catalog regression coverage and run the Phase 2 verification suite.

### Phase 2.1 verification

- Neon migration `20261207163000_actual_product_catalog_fields` applied to the isolated development branch without resetting data.
- The import removed 10 unused fictional samples and reconciled 2 sample cart items. No historical sample dependencies required deactivation.
- Database verification found exactly five active actual products with prices 30,000 / 36,000 / 45,000 / 63,000 / 60,000 MMK in the supplied product order; no active REPLICA or sample product.
- The storefront uses five local square development packshots under `public/products/`; they are not hotlinked or generated. Owner usage approval or replacement assets remain required before production publication.
- Product detail rendering normalizes missing legacy metadata before list parsing; the reported `recommendedWeather.split` runtime error is covered by regression testing.
- Cart reads and mutations now use bounded Neon transaction timeouts, transient connection retries and coalesced client refreshes after the observed 503/cold-start behavior.
- Remaining catalog release blockers are owner-confirmed inventory quantities, YSL Y EDP variant confirmation, and final usage approval for the development bottle assets. Phase 3 now provides checkout, orders and reservations; payments, receipts, admin CRUD and deployment remain out of scope.

## Phase 3 — Checkout and stock reservation
- [x] Development-only delivery/pickup settings, checkout draft persistence, server-calculated fee and order/item snapshots.
- [x] Atomic checkout, idempotency, per-user active order rule, conditional stock reservation, lazy expiry, cancellation and pending-order recovery.
- [x] Checkout rules, quote validation, idempotency hashing, authorization/error paths, and a development Neon create/retry/cancel/release smoke test.

### Phase 3 verification

- Migration `20261207200000_phase3_checkout` was applied to the isolated Neon development branch without resetting data. Existing counts before migration were 0 orders, 2 users and 5 products; current order count is 0 after the temporary smoke test cleanup.
- Seed preserves the five approved actual products and creates a clearly development-only `ShopSettings` row: delivery and pickup enabled, one labelled test township, 3,000 MMK delivery fee, 30-minute provisional reservation, and `isDevelopment=true`. No merchant or payment credentials were added.
- Checkout verifies the current cart, current product price/stock, server-calculated delivery fee and totals inside a serializable transaction. It reserves using a conditional update, creates order/item/reservation/payment records atomically, clears only matching cart lines, and returns an existing order for a repeated idempotency key.
- `PENDING_PAYMENT` and `PAYMENT_REJECTED` reservations can expire lazily; `PAYMENT_REVIEW` and `PAYMENT_EXCEPTION` are not automatically released. Customer cancellation releases each reservation exactly once. Ownership is checked on order reads and cancellation.
- The Telegram bot order button now opens `/orders`. `/checkout`, `/orders`, `/orders/:id`, and the development-only pending payment page are implemented. Real payment account, QR, receipt upload and approval remain Phase 4.
- Verification results: lint passed, typecheck passed, default tests passed (28 tests, one optional integration test skipped by default), optional development Neon integration smoke passed (create → idempotent retry → cancel → release; 52 seconds due Neon cold start), Prisma validation passed, migration status is up to date, production build passed, and unauthenticated local API checks returned the expected 401 responses.
- Remaining Phase 3 QA blocker: a competing-final-unit stress test has not been run against the shared development branch because it would require deliberately contending on owner-visible stock. Run it against a separate disposable development/test branch before production readiness.

## Phase 4 — KBZPay and receipts
- [x] Configurable development merchant account/QR with safe missing-config state, copy controls, payment page, upload preview and explicit disabled-by-default payment flag.
- [x] Mini App and bot receipt fallback using the same server-side payment service, ownership checks, JPEG/PNG/WebP signature validation, generated private keys, dedupe and bounded notification retry path.
- [x] Admin review queue and approve/reject workflow with allowlist authorization, unique normalized transaction reference, audit events, atomic stock finalization and late-receipt exception handling.
- [x] Customer payment/order status and notification records, admin fulfillment transitions, product editing, private product image upload, inventory adjustments and shop settings.
- [x] Admin notification fan-out: backward-compatible `ADMIN_CHAT_ID`, optional `ADMIN_CHAT_IDS`, and allowlisted Telegram recipients are deduplicated and delivered as independent notification jobs.
- [x] Fix Telegram WebView admin mutation requests: admin actions now obtain a session-bound CSRF token and send it with approve/reject, settings, QR, product and inventory mutations while retaining the server-side origin/CSRF guard.
- [ ] Real Telegram receipt/admin callback test, failed Telegram delivery retry, expired/rejected receipt recovery, and final-stock stress test on an isolated disposable Neon branch.

### Phase 4 verification

- Migration `20261207164012_phase4_payment_admin` and constraint migration `20261207211000_phase4_constraints` were applied to the linked development Neon branch without resetting existing tables or orders. `prisma migrate status` reports the database is up to date.
- The schema now includes receipt content metadata, persistent Telegram receipt selection context, fulfillment notes, payment configuration, support contact and low-stock threshold. The `ShopSettings` check constraint prevents enabling payment without merchant name, phone and QR.
- Development database verification found five approved non-sample products, existing development users/orders preserved, all Phase 4 tables present, a private QR object readable with authenticated Files SDK access, and anonymous object access denied with HTTP 403. A temporary PNG upload/download/delete smoke test left no object behind.
- The supplied KBZPay QR and merchant details were configured only in development. `paymentEnabled=false` and `isDevelopment=true` remain intentional until the owner reviews and enables payment from the admin settings page.
- The reported admin Mini App error `Invalid request origin` was caused by Telegram WebView mutation requests not carrying an `Origin` header accepted by the same-origin fallback. The admin client now requests `/api/auth/csrf` after the allowlisted session is established and sends the returned session-bound token on protected mutations; Telegram signature validation and admin authorization remain unchanged.
- Local smoke checks: `/api/health` returned 200, the home page returned 200, unauthenticated admin returned 403, and unauthenticated payment access returned 401. No payment was approved and no production resource was touched.
- Automated verification before Phase 4.1: lint passed, `npm run typecheck` passed, production build passed, and the default tests passed with the optional database integration test skipped. The admin WebView CSRF/origin fix is included in the current working tree.
- Remaining Phase 4 blockers: real Telegram receipt/admin callback testing, explicit owner payment enablement, receipt retention/deletion policy, scheduled notification worker, and isolated concurrency testing.

## Phase 4.1 — Admin refinement and owner acceptance
- [x] Review Phase 4 environment hygiene, admin authorization, notification fan-out, product management, inventory history, simulation safety, and retry UI.
- [x] Add `/admin` bot entry and allowlisted Telegram WebApp access; recheck admin identity on every page/API and record Telegram user IDs in audits.
- [x] Add backward-compatible `ADMIN_CHAT_IDS` recipient configuration with deduplication and independent outbox jobs; document that private chats must start the bot first.
- [x] Add inactive product draft creation, complete metadata editing, private image preview/replace with old-object cleanup, activate/deactivate controls, inventory restock/correction, and movement history.
- [x] Add development-only payment simulation with an explicit Burmese no-real-money warning, no QR exposure, no stock/revenue effect, test order markers, and database safety constraint.
- [x] Return the current confirmed state for stale approval actions and map serializable approval conflicts to a refreshable temporary error.
- [x] Add failed-notification visibility and bounded manual retry controls in the admin dashboard.
- [x] Add regression coverage for recipient deduplication, simulation mode safety, inactive product drafts, and admin request protection.
- [ ] Complete real Telegram receipt/admin callback acceptance, disposable-branch final-stock concurrency, and scheduled notification delivery verification.

### Phase 4.1 verification
- Migration `20261208100000_phase41_payment_simulation` was applied to the isolated `wira-fragrance-dev` development branch without reset; Prisma migration status is up to date. Development seed preserved the existing managed catalog and no temporary test rows remain.
- Development settings were verified as non-live: `paymentEnabled=false`, simulation enabled, and `isDevelopment=true`. Simulation orders are marked separately, are not reserved, do not decrement stock, and are excluded from revenue.
- Private Object Storage remains the `uploads` bucket. The optional live simulation integration test timed out during the Phase 4.1 checkpoint and was not reported as a pass at that time; the full live storage flow was subsequently verified successfully in Phase 4.2 with bounded SDK timeouts.
- Remaining blockers: owner stock confirmation, YSL variant confirmation, bottle-image usage permission, live payment/merchant verification, receipt retention policy, final-stock concurrency on a disposable branch, scheduled retries, Node 22+ deployment runtime confirmation, and Git history credential cleanup decision. No production resource was changed and no history rewrite/force-push was performed.

## Phase 4.2 — Integration testing, performance and Render staging verification
- [x] Verify local/public health, catalog routes, Git checkpoint, disk space, Node/npm/Next versions and deployment configuration candidates without deploying.
- [x] Verify the isolated Neon project/branch, pooled runtime and direct migration mapping; run schema validation, migration status and the development seed without resetting data.
- [x] Verify Telegram `getMe`, webhook configuration, pending updates, command list, secure webhook rejection and invalid-initData rejection; no credential rotation or Telegram mutation was performed.
- [x] Verify private Object Storage DNS/TLS reachability, upload, head, download, content match, prefix listing, anonymous 403 and deletion using a unique disposable object.
- [x] Run development-safe order/payment simulation and a disposable product/image lifecycle test; confirm no test rows, reservations or objects remain from these runs.
- [x] Capture low-volume public/local performance samples and review session, Telegram signature, webhook secret, origin/CSRF, private storage and safe logging paths.
- [x] Apply the compatible Prisma 6.19.3 patch update; retain a documented exception for the remaining transitive high Prisma/config advisories rather than forcing a downgrade or major change.
- [ ] Verify Render dashboard deployed commit/runtime/environment values with owner access; run final-stock concurrency on a separate disposable Neon branch; add scheduled notification delivery before production readiness.

### Phase 4.2 verification

- Public Render GET checks returned 200 for `/api/health`, `/api/products` and the Versace product detail route. Local GET checks returned 200 for the same routes. The local dev server was already running; no server restart or deployment was performed.
- Neon CLI confirmed project `wira-fragrance-dev` (`fancy-sun-05126977`), default branch `production`, region `aws-ap-southeast-1`. Pooled Prisma connectivity returned five active approved products and the expected development simulation settings. Direct Prisma validation and migration status passed when explicitly mapped with `DIRECT_URL="$DATABASE_URL_UNPOOLED"`; seed reported zero new products and preserved owner-managed records.
- The database query found 15 application tables, 47 indexes, 164 constraints and exactly five active non-sample products. Product prices were verified as 30,000 / 36,000 / 45,000 / 63,000 / 60,000 MMK; current database values were preserved.
- Files SDK probe passed DNS/TLS reachability, upload, head, download with exact content match, prefix list, anonymous HTTP 403 and delete. The unique probe key was removed. The disposable product test covered inactive create, metadata edit, image replacement, activation/deactivation, invalid format/oversize validation and cleanup.
- Development order integration passed with idempotent retry and cancellation. Development payment simulation passed receipt upload, admin approval and duplicate approval while leaving stock/revenue unchanged; test-specific users, orders, receipts and reservations were absent after cleanup. The order integration assertion now accounts for the intentional no-reservation simulation mode.
- Telegram `getMe`, webhook info and commands returned successfully. Webhook URL matched the Render app, pending updates were zero, no last error was reported, and the menu button origin matched the Render app after normalizing Telegram's trailing slash.
- Public performance samples (five each) ranged approximately 0.88–1.31s health, 0.88–2.43s catalog, and 0.89–3.70s product detail. Local samples ranged approximately 0.003–0.036s health, 2.83–8.01s catalog and 0.55–1.64s product detail. Authenticated cart/admin/checkout latency was not measured without reusing a real user session.
- `npm audit --omit=dev --audit-level=moderate` still reports four high transitive issues through `@prisma/config` (`deepmerge-ts` stack exhaustion and `effect` template-literal ReDoS). The Prisma patch reduced the earlier effect advisory set but does not eliminate these; `npm audit fix --force` proposes an unsafe Prisma downgrade and was not used.
- Remaining blockers: Render dashboard deployment metadata/runtime confirmation, separate-branch final-stock concurrency, scheduled notification delivery, owner asset/stock approval, receipt retention policy, production payment decision and the transitive Prisma/config advisory review. No production resource was changed.

## Phase 5.1 — Production readiness, security and infrastructure preparation

- [x] Create the requested Phase 4.2 checkpoint commit after reviewing staged files for secrets; keep Phase 5.1 changes uncommitted and unpushed for review.
- [x] Add explicit `DEPLOYMENT_ENV` production safeguards, fail-closed production validation, development-only seed/catalog/payment guards, and a repeatable Node `24.22.1` runtime pin.
- [x] Add a bounded authenticated worker endpoint for notification outbox delivery and expired unpaid/rejected reservation reconciliation; do not activate a scheduler.
- [x] Add notification lease/claim/backoff indexes and regression tests for concurrent claims, scheduler authentication, backoff and production simulation rejection.
- [x] Apply the Phase 5.1 Prisma migration to the isolated `wira-fragrance-dev` development branch without reset; run seed and verify tables, indexes, constraints and five active non-sample products.
- [x] Review local environment isolation, ignored secret files, historical tracked files, Render deployment configuration candidates, backup/recovery controls and release/rollback documentation.
- [ ] Obtain Render dashboard access to verify deployed commit, runtime, environment values, logs and service configuration.
- [ ] Pass the disposable Neon concurrency suite; the attempted run timed out after 180 seconds and was not counted as a pass. The temporary branch and test data were cleaned up.
- [ ] Run an owner-approved staging worker schedule, isolated restore drill, owner acceptance, dependency advisory decision and production environment check.

### Phase 5.1 verification

- Checkpoint commit: preceding Phase 4.2 checkpoint `b69a7db` (`test: complete Phase 4.2 integration and staging verification`); current Git tracking was `0 ahead / 0 behind` at the Phase 5.1.1 review. The Render deployed revision remains unverified.
- Neon target: dedicated development project `wira-fragrance-dev` (`fancy-sun-05126977`), branch `production`, `aws-ap-southeast-1`. No production project or resource was modified.
- Database: migration `20261208120000_phase51_notification_worker` applied successfully; `prisma migrate status` reports up to date; seed created zero new products; verification found 16 application tables, 48 indexes, 165 constraints, the new notification columns/indexes and five active non-sample products.
- Migration repair: a pre-existing rolled-back Prisma metadata row (`20261207210000_phase4_payment_admin`) had zero applied steps, no finished timestamp and no local migration file. It was removed from `_prisma_migrations` only after those conditions were verified; no application table or data was reset or deleted.
- Direct connectivity: the direct Neon endpoint returned intermittent `P1001`/schema-engine failures. A later direct `migrate status` passed, but a no-op direct `migrate deploy` hit `P1002` while acquiring Prisma's advisory lock. The migration was applied successfully through the pooled endpoint after the branch and target were rechecked; direct migration reliability remains a release blocker to resolve before production.
- Scheduler: route authentication, bounded claims, retry backoff and reservation reconciliation are implemented and unit-tested. No Render Cron Job or production scheduler was created.
- Concurrency: the isolated branch test was attempted after applying the migration but timed out at 180 seconds on Neon. The branch was deleted and cleanup checks removed temporary rows/objects; no passing stress result is claimed.
- Render: public smoke checks from Phase 4.2 remain the available evidence; Render dashboard commit/runtime/environment/log verification was not possible from this workspace.
- Security: `.env`, `.env.local` and `.neon` are ignored and absent from Git history; `.env.example` remains placeholder-only. No history rewrite or force-push was performed. Transitive Prisma/config advisories remain under review.
- Remaining blockers: direct Neon migration endpoint stability, Render dashboard access, passing isolated concurrency, staging worker/restore verification, dependency advisory decision, owner approval of catalog/assets/stock/receipt retention, and production payment/bot/storage separation. See [docs/PHASE_5_1_1_REPORT.md](./PHASE_5_1_1_REPORT.md) for the bounded direct connectivity, cost and release-gate evidence.

## Phase 5.1.1 — Staging deployment preparation and final release gates

- [x] Review Phase 5.1 changes for secrets, private assets, migration/worker inclusion and scope; prepare the requested local checkpoint commit.
- [x] Prepare exact existing Render staging settings, migration procedure, worker Cron configuration and rollback guidance without creating a service or scheduler.
- [x] Run bounded direct/pooled Neon DNS/TLS and direct migration-status diagnostics without resetting or modifying the shared database.
- [x] Reconcile dependency audit and historical credential findings without printing values or rewriting history.
- [x] Document production isolation, current provider cost references, owner approval checklist and final acceptance sequence.
- [ ] Verify Render dashboard deployment revision/runtime/auto-deploy settings with owner access.
- [ ] Pass isolated PostgreSQL concurrency tests; the disposable Neon run timed out and local Docker PostgreSQL was unavailable.
- [ ] Complete a safe backup/restore rehearsal and staging worker execution.
- [ ] Resolve or approve the high transitive Prisma/config advisories and historical credential cleanup plan.
- [ ] Complete owner/customer acceptance and production resource separation.

### Phase 5.1.1 verification

- Full evidence and release decision: [docs/PHASE_5_1_1_REPORT.md](./PHASE_5_1_1_REPORT.md).
- Result: partially passed; production release is blocked. No production resource, real payment, paid scheduler or Phase 5.2 work was started.

## Phase 5 — QA and deployment
- [ ] Lint, typecheck, tests, build and integration suite with separate test DB; verify all SRS acceptance criteria.
- [ ] Render service, reviewed migrations, environment setup, BotFather URL and webhook; no deploy without user authorization/config.
- [ ] Verify real device, owner bot receipt, actual account details, safe private receipt handling, backup/restore, fulfillment rules, admin access.
- [ ] Resolve release blockers; free hosting cold start and retention limitations communicated. Production release only after owner approval and end-to-end testing.

## Out of scope until MVP passes
AWS, Docker, separate backend, multi-size products, marketing campaigns, loyalty, advanced analytics, automated KBZPay integration, external delivery integration, complex dashboards.
