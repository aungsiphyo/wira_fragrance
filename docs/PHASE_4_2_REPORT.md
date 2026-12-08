# Phase 4.2 Verification Report

Date: 2026-12-08

Scope: development/staging verification only. No production database, payment, Telegram credential rotation, Render deployment, or history rewrite was performed.

## A. Repository and runtime

- Local checkpoint: `7cf398f` (`feat: refine Phase 4 admin operations and test payments`). Local `main` and `origin/main` point to the same commit.
- Working tree changes for this phase are limited to documentation, the Prisma patch version, and a simulation-aware integration assertion.
- Node: 26.3.1; npm: 11.16.0; Next.js: 16.5.0.
- Disk: 19 GiB available; `.next` was 226 MiB and `node_modules` was 845 MiB. No cleanup was required.
- No `render.yaml`, Dockerfile or Procfile is present. The service uses the package scripts: `npm run build` and `npm run start`.

## B. Render public verification

The public Render service `https://wira-fragrance.onrender.com` returned HTTP 200 for:

- `/api/health`
- `/api/products`
- `/products/versace-eros-flame-edp`

The local server returned HTTP 200 for the same routes. Render dashboard/API access was not available through the workspace, so the deployed commit, Node runtime, Render environment values, instance type and deploy log could not be independently confirmed. The public service is reachable, but this is not a substitute for the dashboard review.

## C. Environment contract

The ignored local environment contains the required database, Telegram, session, admin and Object Storage variables. Values were never printed. `DATABASE_URL` is pooled; `DATABASE_URL_UNPOOLED` is direct; `DIRECT_URL` is supplied to Prisma CLI commands by explicit shell mapping. `APP_URL` is valid HTTPS and matches the Render hostname. `.env.example` contains placeholders only; `.env.local`, `.env` and `.neon` are Git-ignored and not tracked.

The secure session cookie is HttpOnly, SameSite=Lax and secure in production. Admin authorization remains an allowlist and fails closed when empty. Admin configuration is not needed for customer auth or basic bot commands, but production readiness still requires it.

## D. Telegram verification

- `getMe`: passed for the development bot; identity was inspected without exposing the token.
- `getWebhookInfo`: passed; webhook URL matches the Render app, pending update count is zero, and Telegram reports no last error.
- Bot commands: `start`, `help`, `myid`, `admin_test` are registered.
- Menu button: type `web_app`, text `Shop`; its origin matches `APP_URL`. Telegram stores the same root URL with a trailing slash, so raw string equality differs only by that normalization.
- Requests without the webhook secret return 401 locally and publicly.
- Invalid Telegram initData returns 401 locally and publicly.
- Signature validation, freshness checks, session signing and admin checks remain server-side.

No webhook/menu mutation or credential rotation was performed in this phase.

## E. Neon database verification

Neon CLI confirmed the dedicated development project `wira-fragrance-dev` (`fancy-sun-05126977`), default branch `production`, region `aws-ap-southeast-1`.

- Prisma schema validation: passed with `DIRECT_URL="$DATABASE_URL_UNPOOLED"`.
- Migration status: 7 migrations found; database is up to date.
- Seed: passed; `0` new products were created and owner-managed products were preserved.
- Runtime connectivity: pooled and direct connectivity both succeeded during verification.
- Tables: 15 application tables plus `_prisma_migrations`.
- Indexes: 47.
- Constraints: 164 information-schema constraints, including the reviewed stock, amount, quantity, total arithmetic and active-order protections.
- Active catalog: exactly five non-sample products.
- Development settings: `paymentEnabled=false`, `paymentSimulationEnabled=true`, `isDevelopment=true`.

Current active catalog prices were observed as 30,000 / 36,000 / 45,000 / 63,000 / 60,000 MMK. Existing users, orders, receipts and owner-managed stock were preserved; no reset or destructive seed was used.

## F. Neon Object Storage

The private `uploads` bucket was tested with a unique disposable key using the Files SDK:

- HTTPS endpoint reachability: passed; HEAD returned a provider method response rather than a network failure.
- Upload: passed.
- Head metadata: passed.
- Download: passed; returned content matched the uploaded text exactly.
- Prefix list: passed; the probe appeared in the scoped listing.
- Anonymous GET: HTTP 403, as required for a private bucket.
- Delete: passed; the probe was removed.
- SDK timeout: 15 seconds; probe retries disabled to make failures bounded and observable.

The current region variable is the supported `ap-southeast-1` form. No credentials or endpoint values were printed.

## G. Product/image integration

A disposable inactive product was created in the development database, edited, assigned a private catalog image, replaced with a second image, activated, deactivated and cleaned up. Invalid format and over-5-MB validation were rejected. The temporary product, audit rows and private objects were removed.

The five approved catalog records were not modified. YSL variant confirmation and final permission for the development bottle assets remain owner decisions.

## H. Order/payment simulation

- Development order integration passed with idempotent retry and cancellation.
- Development payment simulation passed receipt upload, review, approval and duplicate approval.
- Simulation orders are marked `WF-TEST-*`, do not reserve or decrement stock, and are excluded from revenue.
- Test-specific users, orders, receipt attempts and reservations were absent after cleanup.
- The integration assertion was corrected to reflect the intentional no-reservation simulation rule.
- No real payment, merchant setting, QR or production stock was used.

Final-stock concurrency was not run against the shared branch. A separate disposable Neon branch requires owner authorization before that test.

## I. Performance and security

Five low-volume GET samples were collected without load testing:

| Route | Public range | Local range |
|---|---:|---:|
| `/api/health` | 0.88–1.31 s | 0.003–0.036 s |
| `/api/products` | 0.88–2.43 s | 2.83–8.01 s |
| Product detail | 0.89–3.70 s | 0.55–1.64 s |

The catalog latency is consistent with Neon cold-start/network variability; no unmeasured optimization is claimed. Authenticated cart, checkout and admin routes were not benchmarked by reusing a real session.

`npm audit --omit=dev --audit-level=moderate` still reports four high transitive issues through Prisma config: `deepmerge-ts` recursive-graph stack exhaustion and `effect` template-literal ReDoS. The compatible Prisma 6.19.3 patch was applied; `npm audit fix --force` proposes an unsafe downgrade and was not used. These packages are primarily Prisma tooling/config dependencies, but the dependency chain is installed with the application and needs a future reviewed update.

## J. Remaining blockers

1. Render dashboard access is required to confirm deployed commit, Node 22+ runtime, environment names, build/start commands and service logs.
2. Run final-stock concurrency only on a disposable Neon branch after authorization.
3. Add a scheduled notification worker before relying on retry delivery for production.
4. Owner must confirm stock quantities, YSL variant and image usage permissions.
5. Owner must approve payment enablement, merchant verification and receipt retention/deletion policy.
6. Review the remaining Prisma/config advisories when a compatible non-downgrade fix is available.
7. Complete the Git history cleanup decision for previously exposed credential-shaped history; no rewrite or force-push was performed.
