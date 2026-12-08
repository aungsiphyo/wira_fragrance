# Wira Fragrance

Myanmar-first Telegram Mini App MVP for authentic branded perfume 10 ml decants.

## Local development

Requirements: Node.js 22+ and a development PostgreSQL database (Neon is recommended). The current private Files SDK requires Node.js 22 or newer. No production database is needed for Phase 0.

```bash
npm install
cp .env.example .env.local
# Replace the development placeholders in .env.local, or use the linked Neon project setup below.
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Open `http://localhost:3000`. The liveness endpoint is `GET /api/health`.

For the isolated development database only, import the approved Phase 2.1 catalog after migration:

```bash
npm run db:import-catalog
```

This idempotent command removes unused fictional development samples, deactivates any sample with historical dependencies, reconciles sample items out of carts, and imports exactly five approved products. It refuses to run when `NODE_ENV=production`. Newly created products receive 10 units only as development fixtures; do not run the import against production or treat those quantities as verified inventory.

## Phase 1 Telegram development

Configure the Telegram values in ignored `.env.local`. For a real Mini App, expose the local server over temporary HTTPS, for example with Cloudflare Quick Tunnel:

```bash
npm run dev
cloudflared tunnel --url http://localhost:3000
```

Set `APP_URL` to the HTTPS tunnel URL, then configure the development bot without registering anything automatically at build or startup:

```bash
npm run telegram:set-webhook
npm run telegram:set-menu
npm run telegram:webhook-info
npm run telegram:remove-webhook # cleanup when finished
```

Message the bot with `/myid` in a private chat to retrieve the numeric user and chat IDs, then place the admin values in `.env.local`. Test the Mini App from the bot's Shop button inside a real Telegram client; the app does not provide a public mock-authentication bypass.

Phase 1 authenticates raw `Telegram.WebApp.initData` server-side, issues a signed HttpOnly session cookie, and uses the existing Prisma `WebhookUpdate` model for retryable duplicate-update protection. `/start`, `/help`, `/myid`, the Shop menu/button, and the “ကျွန်ုပ်၏ အော်ဒါများ” Mini App button are available.

Validation commands:

```bash
npm run lint
npm run typecheck
npm test
npm run db:validate
npm run build
```

## Environment

See [.env.example](./.env.example) for the complete placeholder list. `DATABASE_URL` is the pooled Neon runtime URL; Neon CLI also supplies `DATABASE_URL_UNPOOLED` as the direct connection. Map that value to Prisma's `DIRECT_URL` when running migration or seed commands. Phase 1 also requires the Telegram bot, webhook, admin, session and app URL values. `ADMIN_TELEGRAM_IDS` is the numeric authorization allowlist; `ADMIN_CHAT_ID` and optional comma-separated `ADMIN_CHAT_IDS` are notification destinations and must be private chats where the bot has been started. Merchant payment details are intentionally not included.

### Verified Neon development setup

Phase 0.1 is linked to the isolated Neon project `wira-fragrance-dev` (`fancy-sun-05126977`) on branch `production` in `aws-ap-southeast-1`. The organization is on the free plan. Neon writes its direct connection as `DATABASE_URL_UNPOOLED`; migration and seed commands use that value as the existing `DIRECT_URL` input without exposing it in logs.

For the linked Neon `.env.local`, run Prisma CLI commands with the direct URL mapping used during verification:

```bash
set -a; . ./.env.local; set +a
DIRECT_URL="$DATABASE_URL_UNPOOLED" npm run db:validate
DIRECT_URL="$DATABASE_URL_UNPOOLED" npx prisma migrate deploy
DIRECT_URL="$DATABASE_URL_UNPOOLED" npx prisma db seed
```

The project config in [neon.ts](./neon.ts) provisions the private `uploads` Object Storage bucket. Neon injects `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`, and `AWS_REGION` into the ignored `.env.local` file. Never commit `.env.local` or `.neon`.

The private bucket was tested with the Files SDK again during Phase 4.2: DNS/TLS reached the configured endpoint, a unique text object uploaded, was readable and listed, returned HTTP 403 without authentication, and was deleted. The probe content matched exactly and no probe object remains. SDK operations use a 15-second timeout and no automatic retry for the probe.

## Phase 0 database

The Prisma schema and initial migration define users, products, carts, checkout drafts, orders, order items, reservations, payments, receipts, inventory movements, shop settings, audits, notifications and webhook deduplication. Database checks enforce nonnegative MMK/stock/quantities, `reserved <= onHand`, and order total arithmetic. A partial unique index permits only one active unpaid/review/exception order per user.

The initial foundation seed was intentionally conservative. The current development catalog is maintained by the approved Phase 2.1 import workflow; the Phase 3 seed creates only a labelled development `ShopSettings` row and never overwrites owner-managed payment settings. Supplied KBZPay details and the QR are configured only in the ignored development database/private bucket; no payment values are committed to source control.

## Phase 3 checkout and orders

Phase 3 adds a persistent checkout draft, development-only delivery/pickup configuration, server-authoritative quote calculation, atomic stock reservations, idempotent order creation, expiry/cancellation release, order history and pending-order recovery. The database remains authoritative for prices, totals, reservations and order ownership.

The seeded development settings are deliberately non-production: delivery and pickup are enabled for the labelled test township `ရန်ကုန် (စမ်းသပ်မှု)`, delivery is 3,000 MMK, and reservations last 30 minutes. Change these only through a reviewed settings/admin workflow before any real use. No merchant name, phone, QR, KBZPay account or payment credential is present.

Customer flow:

1. Add products to the persistent cart and open `ငွေချေရန် ဆက်သွားမည်`.
2. Enter a name and phone number, choose delivery or pickup, and use the development township when testing delivery.
3. Submit once; retrying the same request is idempotent. The order page shows the public order code and pending payment state.
4. Use `ကျွန်ုပ်၏ အော်ဒါများ` or `/orders` to recover a pending order. The payment page restores the order total and payment state; it shows the safe disabled state until an authorized admin enables development payment settings.
5. Cancel a pending order from its detail page to release its provisional reservation.

API routes added in this phase are `GET /api/checkout`, `PUT /api/checkout/draft`, `POST /api/orders`, `GET /api/orders`, `GET /api/orders/:id`, and `POST /api/orders/:id/cancel`. Mutations require the verified Telegram session plus same-origin or session-bound CSRF protection.

Run the optional real development-branch smoke test only against the linked isolated Neon development database:

```bash
set -a; . ./.env.local; set +a
RUN_DB_INTEGRATION=1 npm test -- tests/order-integration.test.ts
```

This creates and removes a temporary test user/order and verifies idempotent retry plus reservation release. A competing-final-unit stress test still belongs on a separate disposable test branch.

Phase 3 verification on the linked development branch: migration status is up to date; the five approved products remain active with 10 development units each; `ShopSettings` is development-only; lint, strict typecheck, 28 default tests, Prisma validation and production build passed; the optional Neon create/retry/cancel/release smoke test passed; and unauthenticated order/checkout API requests returned 401. There are no persisted temporary smoke-test rows or reservations.

## Scope boundary

Phase 0 and Phase 0.1 provide the project foundation, isolated Neon development database and private Object Storage bucket. Phase 1 adds Telegram identity, bot entry, webhook handling, admin identity utilities and the minimal neutral-first Telegram-aware shell. Phase 2 and Phase 2.1 add the approved catalog and persistent cart. Phase 3 adds checkout, provisional reservations and order recovery. Phase 4 adds the development-safe KBZPay payment workflow, private receipt storage, admin review, inventory finalization, fulfillment and shop settings. Production deployment and final real-payment approval remain Phase 5 blockers.

## Phase 4 payment, receipts and admin operations

Phase 4 adds a server-authoritative payment state machine, private receipt uploads through the Neon Files SDK, Telegram receipt fallback, an admin review dashboard, product/inventory controls, shop settings and bounded Telegram notification retries. Receipt submission never confirms an order: only an allowlisted admin can approve an exact amount with a unique normalized transaction reference. Approval consumes reservations and decrements stock atomically once.

The supplied development KBZPay name, phone and QR are stored in the linked development Neon `ShopSettings` row and private `uploads` bucket. `paymentEnabled` remains `false` until the owner reviews the QR and enables it from `/admin/settings`. The QR is served only through an authenticated order route; receipt files remain private and are never placed in `public/`. The admin settings page validates that a name, phone and QR exist before payment can be enabled.

Customer routes include `GET /api/payment/:orderId`, `GET /api/payment/:orderId/qr`, `POST /api/payment/:orderId/receipt` and authenticated receipt retrieval. Admin routes cover dashboard, order review/approval/rejection, fulfillment transitions, settings, QR upload, product CRUD, product image upload, inventory adjustments and failed notification retry. Catalog images are application-proxied from the still-private bucket under a `catalog/` prefix; receipt and payment keys are not anonymously served.

The notification outbox is retryable up to three attempts and is processed opportunistically after state-changing requests. `ADMIN_CHAT_ID` remains supported for backward compatibility; `ADMIN_CHAT_IDS` adds comma-separated private notification chats, and configured allowlisted Telegram IDs remain compatible notification recipients. All recipient keys are deduplicated and delivered independently, so one blocked chat does not suppress another. Each recipient must have started a private chat with the bot. Phase 5.1 adds the authenticated `POST /api/internal/worker` endpoint with bounded notification claims and expired-reservation reconciliation; it is not scheduled or activated on Render yet. Receipt retention/deletion policy and the final payment enablement decision require owner approval.

Admin mutations in Telegram WebView use a session-bound CSRF token from `GET /api/auth/csrf`. This keeps approve/reject, settings, QR upload, product and inventory actions protected when Telegram does not send a same-origin `Origin` header. Telegram `initData` signature validation and the admin allowlist remain required. After deploying this fix, reopen the Admin Mini App, open a payment-review order, enter the verified transaction reference, and use the approve button again.

### Phase 4.1 admin refinement and safe testing

The `/admin` bot command and the `ဆိုင်စီမံရန်` Mini App button are shown only to allowlisted Telegram user IDs. Every admin page and API rechecks the session allowlist server-side; audit records use the authenticated Telegram user ID. A user ID and chat ID often match in a private chat, but they are different concepts and group chat IDs must not be used as the admin authorization allowlist.

The admin product screen can create inactive drafts, edit the complete catalog metadata, preview/replace private catalog images, activate/deactivate products, restock or correct inventory with a reason, and view inventory movement history. New images are persisted before the old catalog object is removed, and failed database updates clean up the new object to avoid orphan files.

Development payment simulation is explicit and isolated: `paymentSimulationEnabled=true` is allowed only with `isDevelopment=true` and `paymentEnabled=false`. Simulation orders use `WF-TEST-*` codes, show `စမ်းသပ်မှုသာဖြစ်သည် — ငွေအစစ်မလွှဲပါနှင့်`, do not display a real QR, do not reserve/decrement stock, and are excluded from revenue. Test receipts and approvals still exercise the review/audit path, and stale approval actions return the current confirmed status. A database check constraint prevents enabling simulation in production or alongside live payment.

Phase 4.1 verification on the isolated development branch: the simulation migration was applied without reset, migration status is up to date, the seed preserved the existing catalog, and the development settings remain `paymentEnabled=false` with simulation enabled. Default unit/security tests cover admin recipient deduplication, simulation safety, inactive product drafts, and admin request protection. Phase 4.2 repeated the private storage probe successfully and completed the development payment simulation E2E; cleanup checks found no rows or objects created by those tests. Storage operations retain a bounded 15-second SDK timeout.

Owner acceptance sequence: use two allowlisted private Telegram accounts to run `/start`, `/myid`, `/admin_test`, `/admin`, and the Admin Mini App; use a normal customer account to confirm `/admin` and `/admin` routes are denied. In the Admin Mini App, create a draft product, edit metadata, upload/replace its image, add stock with a reason, inspect history, and activate it. With development simulation enabled, create a test order, upload a harmless test image, approve it with a clearly marked test reference, repeat the stale approval, and confirm no stock or revenue changes. Do not transfer real money during this test.

Remaining release blockers are owner-confirmed stock quantities, the provisional YSL variant, final permission for bottle assets, live payment approval and merchant verification, receipt retention/deletion policy, final-stock concurrency testing on a disposable branch, scheduled notification delivery, Render dashboard/runtime confirmation, and the remaining transitive Prisma/config security advisories. Historical credential exposure still requires the previously proposed Git history cleanup decision; no rewrite or force-push was performed.

### Phase 4.2 integration verification

The full Phase 4.2 report is in [docs/PHASE_4_2_REPORT.md](./docs/PHASE_4_2_REPORT.md). The public Render URL returned 200 for health, catalog and product detail routes; local health and the same catalog routes also returned 200. Telegram `getMe`, webhook info and command inspection passed. The webhook is configured for the Render app and has no pending updates or reported Telegram error; the menu button points to the same Render origin (Telegram stores a trailing slash).

The isolated Neon project and `production` branch were verified with the Neon CLI. Prisma validation and migration status passed with `DIRECT_URL="$DATABASE_URL_UNPOOLED"`; seed preserved the existing catalog. The Phase 4.2 snapshot found five active approved products, 15 application tables, 47 indexes and 164 constraints. The current Phase 5.1 database verification is recorded in [docs/PHASE_5_1_REPORT.md](./docs/PHASE_5_1_REPORT.md) without exposing private payment values.

The optional live order test passed through the pooled runtime connection after the test was made aware that development simulation orders intentionally do not reserve stock. The payment simulation passed through receipt upload, review, approval and duplicate approval without changing stock or revenue. A disposable product/image lifecycle test passed and cleaned its product, audit rows and private objects. No real payment or production resource was used.

The remaining Phase 4.2 blockers were carried into the Phase 5.1 report. See [docs/PHASE_5_1_REPORT.md](./docs/PHASE_5_1_REPORT.md), [docs/NOTIFICATION_WORKER_RUNBOOK.md](./docs/NOTIFICATION_WORKER_RUNBOOK.md), [docs/DEPLOYMENT_RUNBOOK.md](./docs/DEPLOYMENT_RUNBOOK.md), [docs/OWNER_ACCEPTANCE_TEST.md](./docs/OWNER_ACCEPTANCE_TEST.md) and [docs/BACKUP_RECOVERY.md](./docs/BACKUP_RECOVERY.md) before production enablement.

### Phase 5.1 production-readiness preparation

Phase 5.1 prepares release controls without launching production. `DEPLOYMENT_ENV` separates development, staging and production behavior. Production readiness requires `DEPLOYMENT_ENV=production`, an HTTPS `APP_URL`, valid admin authorization and notification configuration, a direct migration URL, and a long `SCHEDULER_SECRET`; `npm run env:production-check` validates these names without printing values. Development seed, catalog import, payment simulation and test receipts refuse production settings.

The runtime uses `DATABASE_URL` as the pooled Neon connection and keeps `DATABASE_URL_UNPOOLED`/`DIRECT_URL` for migration operations. The linked development database is still `wira-fragrance-dev` on its `production` branch; no production Neon project, Render environment, webhook, payment account or storage bucket was changed. A stable Node runtime is pinned in [.node-version](./.node-version) to `24.22.1`, with the package engine upper-bounded below Node 25 because the current Files SDK requires Node 22+.

For scheduled processing, a Render Cron Job may run `npm run worker:run` every five minutes against the same environment after owner approval. The runner sends the secret server-side and prints only the HTTP status. No Cron Job was created in Phase 5.1. The endpoint releases only expired `PENDING_PAYMENT`/`PAYMENT_REJECTED` reservations; `PAYMENT_REVIEW` and `PAYMENT_EXCEPTION` remain manual-review states. See [docs/NOTIFICATION_WORKER_RUNBOOK.md](./docs/NOTIFICATION_WORKER_RUNBOOK.md) for the lease, retry and rollback procedure.

The full Phase 5.1 evidence is recorded in [docs/PHASE_5_1_REPORT.md](./docs/PHASE_5_1_REPORT.md). Phase 5.1.1 adds the staging dashboard instructions, bounded Neon connectivity evidence, dependency/history findings, worker schedule cost, backup/concurrency blockers and final release gates in [docs/PHASE_5_1_1_REPORT.md](./docs/PHASE_5_1_1_REPORT.md). Production remains blocked; no production resource or paid scheduler was created.

## Phase 1 verification

Automated lint, strict type checking, security tests and the production build are run before handoff. Real Telegram testing requires a configured development bot token and an HTTPS URL; no production bot or webhook is registered by this repository.

The reported Zod advisory was resolved with the targeted `zod@4.6.7` update. `npm audit --omit=dev --audit-level=moderate` still reports separate transitive advisories through Prisma/config packages; no forced upgrade was applied.

The development bot token was rotated and verified with Telegram `getMe`. The development webhook and Mini App menu button are registered to the ngrok URL above. Database role credentials were rotated in the dedicated Neon development project without changing the schema or data. Manual Telegram client verification covered `/start`, `/myid`, Shop launch, Mini App auth/reload, `/admin_test`, and Neon user persistence.

Manual Phase 1 verification is complete: `/start`, `/myid`, Mini App authentication, admin test notification, and Telegram user persistence in the isolated Neon development database were verified from the real Telegram client.

The current development origin is explicitly allowlisted in `next.config.ts`. Customer authentication uses Telegram's signed `initData` as its trust boundary, so Telegram WebView origins do not get rejected by a same-origin check. Customer authentication and `/start`/`/help`/`/myid` no longer require admin settings; admin authorization remains fail-closed and production readiness still requires valid admin configuration. Authentication requests time out and show a retryable Myanmar error instead of an indefinite spinner. The webhook initializes grammY before processing updates so `/start` and other commands can be handled in a fresh server process.

## Phase 2 catalog and cart

The storefront reads active products from Neon, supports product details, direct add/quantity controls, a persistent PostgreSQL cart, stock-aware reconciliation, and a sticky cart summary. Cart totals and prices are calculated from current database values; client prices and totals are never accepted. Cart mutations require the verified session plus same-origin or a session-bound CSRF token. Checkout, orders, reservations, payments, receipts and admin catalog management remain later phases.

Available customer endpoints are `GET /api/products`, `GET /api/products/:slug`, `GET /api/cart`, and `POST`/`PUT`/`DELETE /api/cart/items/:productId`. The cart is provisional and does not reserve inventory.

Manual Phase 2 testing from the real Telegram Mini App:

1. Start the local server and ngrok tunnel, then open the bot's Shop button.
2. Confirm the catalog shows the five approved products in a two-column layout.
3. Open a product, review its details, add it, increase/decrease quantity, and open the cart.
4. Close and reopen the Mini App from Telegram; confirm the same cart and server-calculated total return.
5. Try adding beyond available stock and confirm the action is rejected without reducing inventory.
6. Remove an item and confirm the empty-cart state appears when the cart is empty.

The development cart migration adds a nullable price-at-add snapshot so a changed product price can be warned about while the current database price remains authoritative. Checkout now revalidates that snapshot against the current database price and reserves only after a successful server-side quote check.

## Phase 2.1 actual catalog and UI refinement

The development database now contains exactly these active 10 ml products: Rasasi Hawas Ice (30,000 MMK), Afnan 9 PM (36,000 MMK), Versace Eros Flame (45,000 MMK), YSL Y Eau de Parfum (63,000 MMK), and JPG Le Male Le Parfum (60,000 MMK). Maison Margiela REPLICA and the previous fictional samples are not customer-visible. The five supplied note pyramids and complete Myanmar product descriptions are stored in PostgreSQL, not React components. Source URLs and image decisions are documented in [docs/catalog/actual-products.md](./docs/catalog/actual-products.md).

The catalog migration adds editable product metadata for display brand, volume, marketed gender, short description, recommended weather, provisional identity status and research source. The regular seed creates only missing actual development products and does not update existing owner-managed records. The explicit import command is the reviewed catalog replacement workflow.

The catalog now includes local square bottle packshots under `public/products/` so the two-column product cards can be reviewed with real product imagery. They are development references and must be replaced or usage-approved by the owner before production publication. Replaceable image references are stored on each product for the future admin panel. The UI uses the compact `ရေမွှေးများ` heading, the supplied Myanmar subtitle, consistent square cards, neutral outlined add controls, scent tags, full note sections and the required Myanmar detail sections. The final product has bottom space reserved so the sticky cart banner does not hide it.

The product-detail mapper and UI normalize missing legacy catalog metadata to empty values, so older records without the newer weather or occasion fields do not crash the page while the catalog is being migrated.

Cart reads and mutations use bounded Neon transaction timeouts, transient connection retries and coalesced client refreshes. This keeps normal cold-start latency within the client retry window while still returning a clear temporary-unavailable response when the database cannot be reached.

The catalog-phase release blockers are owner confirmation of stock quantities, confirmation of the provisional YSL Y EDP variant, and final permission/approval for the development bottle assets. Phase 4 is implemented for development; production payment enablement, receipt retention policy, scheduled notification delivery, isolated final-stock concurrency testing and deployment remain release blockers.
