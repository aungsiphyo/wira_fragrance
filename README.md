# Wira Fragrance

Myanmar-first Telegram Mini App MVP for authentic branded perfume 10 ml decants.

## Local development

Requirements: Node.js 20.9+ and a development PostgreSQL database (Neon is recommended). No production database is needed for Phase 0.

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

Phase 1 authenticates raw `Telegram.WebApp.initData` server-side, issues a signed HttpOnly session cookie, and uses the existing Prisma `WebhookUpdate` model for retryable duplicate-update protection. `/start`, `/help`, `/myid`, the Shop menu/button, and friendly placeholders for later order features are available. Catalog, cart, checkout, payment and inventory workflows remain intentionally out of scope.

Validation commands:

```bash
npm run lint
npm run typecheck
npm test
npm run db:validate
npm run build
```

## Environment

See [.env.example](./.env.example) for the complete placeholder list. `DATABASE_URL` is the pooled Neon runtime URL; `DIRECT_URL` is the direct connection used by Prisma migrations when required. Phase 1 also requires the Telegram bot, webhook, admin, session and app URL values. Merchant payment details are intentionally not included.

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

The private bucket was tested with the Files SDK: a harmless text object uploaded, appeared in a bucket listing, was read back with the expected content, returned HTTP 403 without authentication, and was deleted. No test object remains.

## Phase 0 database

The Prisma schema and initial migration define users, products, carts, checkout drafts, orders, order items, reservations, payments, receipts, inventory movements, shop settings, audits, notifications and webhook deduplication. Database checks enforce nonnegative MMK/stock/quantities, `reserved <= onHand`, and order total arithmetic. A partial unique index permits only one active unpaid/review/exception order per user.

The seed creates ten inactive, fictional development products marked `isSample`; it does not create merchant or payment settings. Never run migrations or seeds against production without an explicit reviewed database target.

## Scope boundary

Phase 0 and Phase 0.1 provide the project foundation, isolated Neon development database and private Object Storage bucket. Phase 1 adds Telegram identity, bot entry, webhook handling, admin identity utilities and the minimal neutral-first Telegram-aware shell. Catalog, cart, checkout, payment, receipt handling and inventory workflows remain for later approved phases.

## Phase 1 verification

Automated lint, strict type checking, security tests and the production build are run before handoff. Real Telegram testing requires a configured development bot token and an HTTPS URL; no production bot or webhook is registered by this repository.

The reported Zod advisory was resolved with the targeted `zod@4.6.7` update. `npm audit --omit=dev --audit-level=moderate` still reports separate transitive advisories through Prisma/config packages; no forced upgrade was applied.

The development bot token was rotated and verified with Telegram `getMe`. The development webhook and Mini App menu button are registered to the ngrok URL above. Database role credentials were rotated in the dedicated Neon development project without changing the schema or data. Manual Telegram client verification covered `/start`, `/myid`, Shop launch, Mini App auth/reload, `/admin_test`, and Neon user persistence.

Manual Phase 1 verification is complete: `/start`, `/myid`, Mini App authentication, admin test notification, and Telegram user persistence in the isolated Neon development database were verified from the real Telegram client.

The current development origin is explicitly allowlisted in `next.config.ts`. Customer authentication uses Telegram's signed `initData` as its trust boundary, so Telegram WebView origins do not get rejected by a same-origin check. Customer authentication and `/start`/`/help`/`/myid` no longer require admin settings; admin authorization remains fail-closed and production readiness still requires valid admin configuration. Authentication requests time out and show a retryable Myanmar error instead of an indefinite spinner. The webhook initializes grammY before processing updates so `/start` and other commands can be handled in a fresh server process.
