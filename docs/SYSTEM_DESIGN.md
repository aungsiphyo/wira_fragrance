# System Design — Modular Monolith

## Architecture
Telegram client -> Next.js Mini App (HTTPS) -> application services -> Neon PostgreSQL.
Telegram Bot API -> Next.js webhook -> grammY handlers -> same application services.
Admin via allowlisted Telegram Mini App and private Telegram bot messages. One Render web service. No separate backend, AWS, Docker or Redis for MVP.

## Suggested layout
```
src/app/                 # app router pages and route handlers
src/app/(shop)/          # catalog, products, cart, checkout, payment, orders
src/app/admin/           # protected admin screens
src/app/api/             # auth, products, cart, orders, payments, admin, webhook, health
src/components/          # shared UI
src/features/           # catalog/cart/orders/payments/inventory/telegram modules
src/lib/server/          # db, env, auth, storage, logging (server-only)
src/stores/              # optional UI-only Zustand state
prisma/                  # schema, migrations, dev seed
tests/                   # unit, integration and concurrency tests
public/                  # logo and demo product assets only
```

## Data model (logical; agent to translate to Prisma and migrations)
| Entity | Essential fields / constraints |
|---|---|
| User | id, telegramUserId unique (BigInt or string), name, username optional, timestamps |
| Product | id, slug unique, brand, name, concentration, description, scentProfile, top/middle/base notes, suitableFor, occasions, image reference, priceMmk, onHand, reserved, active, timestamps |
| Cart | id, userId unique, updatedAt |
| CartItem | cartId, productId, quantity; unique pair |
| CheckoutDraft | userId unique, name/phone, method/address, updatedAt |
| Order | id, publicOrderCode unique, userId, status, checkout idempotency key, name/phone/address/method, subtotal, deliveryFee, total, merchant snapshot, expiresAt, timestamps |
| OrderItem | orderId, productId, product snapshot, unitPriceMmk, quantity |
| Reservation | orderId + productId unique, quantity, state (ACTIVE/CONSUMED/RELEASED), expiresAt |
| Payment | orderId, verified transaction reference unique nullable, verifiedAmount, verifiedBy, reviewedAt, status |
| ReceiptAttempt | orderId, source, Telegram file_id/message_id or private storage key, unique submission key, createdAt |
| InventoryMovement | productId, orderId optional, delta, reason, actor, timestamp |
| ShopSettings | actual merchant info, QR reference, configured fulfillment rules, reservation duration |
| AuditEvent | actor, action, entityId, safe metadata, timestamp |
| Notification | unique event/recipient key, delivery state, attempts, last error (sanitized) |
| WebhookUpdate | Telegram update ID unique, processing state, timestamp (or equivalent deduplication) |

Use database constraints/checks for nonnegative stock, quantity and money and atomic uniqueness. Use migrations for constraints not expressible in ORM. Avoid serializing BigInt directly to JSON. Ensure integration tests use a separate test database. Use Neon pooled runtime URL and migration/direct URL when required by installed Prisma version. Never run destructive schema reset on production.

## API contracts (suggested)
| Method + path | Purpose |
|---|---|
| POST /api/auth/telegram | Validate signed initData, issue secure session |
| GET /api/products | Active catalog with current available stock |
| GET /api/products/:id | Details |
| GET /api/cart | Owner's current cart and quote |
| PUT /api/cart/items/:id | Set absolute quantity (0 removes), validate availability |
| PUT /api/checkout/draft | Persist owner draft |
| POST /api/orders | Atomic checkout with idempotency key |
| GET /api/orders | Owner's orders and resumable order |
| GET /api/orders/:id | Owner or admin order |
| POST /api/orders/:id/receipt | Validated receipt upload |
| POST /api/orders/:id/cancel | Eligible owner cancellation |
| POST /api/telegram/webhook | Validate Telegram secret, dedupe update, handle bot |
| /api/admin/* | Authorized product, stock, order, receipt review and settings operations |
| GET /api/health | Non-sensitive liveness |

Use Zod schemas, stable structured errors (code/message), appropriate HTTP status, and ownership on every endpoint. State-changing cookie-authenticated requests need origin/CSRF defense. Avoid caching personalized cart/payment responses. Use official Telegram validation procedure for raw initData, constant-time signature compare and bounded auth_date; never trust initDataUnsafe. Set cookie secure/httpOnly and appropriate SameSite; test in actual Telegram webview. Separate admin permissions from normal user session. No dev bypass in production.

## Telegram and receipt handling
Use grammY webhook integration appropriate to installed Next.js/grammY versions, Node runtime. Set webhook with secret_token; validate `X-Telegram-Bot-Api-Secret-Token`. Bot commands/menu: Start, Shop, My Orders, Send Receipt, Help and allowlisted Admin. Send owner/admin chat notifications using Bot API; `ADMIN_CHAT_ID` remains backward compatible, optional `ADMIN_CHAT_IDS` provides comma-separated private notification chats, and allowlisted IDs in `ADMIN_TELEGRAM_IDS` remain compatible notification recipients. Deduplicate recipient keys and create independent outbox jobs so one recipient failure does not suppress another. Use short callback identifiers and authorize callback sender. Mini App upload uses authenticated multipart endpoint, max size proposed 5 MB (JPEG/PNG/WebP if validated/supported), private admin chat via sendPhoto or private document as appropriate. Bot accepts photo/image document and stores reusable reference; no receipt URLs containing bot token. For a send failure before durable storage, ask user to retry, don't mark submitted. For stored receipt notification failure, retry or recover from admin queue. Never equate a sent Telegram message with verified funds.

## Configuration and deployment
Create `.env.example` with placeholders only: `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `DIRECT_URL` (if needed), `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET`, `ADMIN_TELEGRAM_IDS`, `ADMIN_CHAT_ID`, `ADMIN_CHAT_IDS`, `SESSION_SECRET`, `APP_URL`, `DEPLOYMENT_ENV`, `SCHEDULER_SECRET`, and the Neon Object Storage variables `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`, `AWS_REGION`. Merchant details are admin-configured (not client secrets but must be accurate). Use server-only env validation with clear missing-config errors; production readiness requires explicit production environment, HTTPS, admin configuration, a direct migration URL and a scheduler secret. Build should not depend on live Telegram or production DB. Do not commit .env files. Configure Render build/start commands according to actual package scripts, bind to PORT; run reviewed Prisma migrations before serving production traffic. Register HTTPS webhook and BotFather Mini App URL; verify bot has private admin chat access. Free Render may sleep; paid always-on service preferable for real payment flows. Lazy reservation expiry works on demand; the authenticated worker endpoint can proactively process bounded notification retries and expired unpaid reservations, but it is not scheduled until staging and owner approval pass. No hard-coded pricing/plan quotas. Private receipt storage policy and independent DB backup required before real launch. Development simulation must be development-only, hide real payment destinations/QR, use test-marked orders, and have no stock or revenue effect.
