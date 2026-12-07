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

Validation commands:

```bash
npm run lint
npm run typecheck
npm test
npm run db:validate
npm run build
```

## Environment

See [.env.example](./.env.example) for the complete placeholder list. `DATABASE_URL` is the pooled Neon runtime URL; `DIRECT_URL` is the direct connection used by Prisma migrations when required. Telegram, session, admin and app URL values must be configured for later phases. Merchant payment details are intentionally not included.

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

Phase 0 and Phase 0.1 provide the project foundation, isolated Neon development database, private Object Storage bucket, minimal neutral-first shell and health endpoint. Telegram identity, catalog, cart, checkout, payment, receipt handling and admin workflows remain for later approved phases.
