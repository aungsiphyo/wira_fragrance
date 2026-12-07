# Software Requirements Specification — Wira Fragrance MVP
Version 1.0 draft · 2026-12-07

## Goal and scope
10–15 perfume SKUs, fixed 10 ml size, direct purchase via Telegram. Customer registration/passwords are not required. Shop owner manually reconciles KBZPay and fulfills orders. System automates catalog, cart, checkout, receipt intake, stock reservation and status notices. No automatic payment gateway, multiple sizes, coupons, loyalty, reviews, AI recommendations or advanced analytics in MVP.

## Actors
Customer (verified Telegram identity); admin (allowlisted Telegram identity); system (API, bot, persistence). A customer must start the bot for reliable direct chat notifications; if not possible, show order state in Mini App and a link to start the bot.

## Functional requirements
| ID | Requirement | Priority |
|---|---|---|
| FR-01 | /start, Shop, My Orders, Submit Receipt, Help buttons; resume unpaid order | Must |
| FR-02 | Catalog: responsive two-column cards, image, brand, exact concentration, 10 ml price, available quantity, direct add/quantity controls; inactive products hidden | Must |
| FR-03 | Product detail: image, description in Myanmar, scent profile, top/middle/base notes, suitable users and occasions; stock and CTA | Must |
| FR-04 | Cart: change quantities/remove, server-priced subtotal, total units, sticky bottom cart summary | Must |
| FR-05 | Persist cart and checkout draft keyed by authenticated user; restore pending order/payment or review status after reload/app switching | Must |
| FR-06 | Checkout: name, phone, fulfillment method, address if delivery, fee and final total; create one pending order atomically | Must |
| FR-07 | Payment: order ID, exact MMK amount, actual configured KBZPay name/phone/QR; copy amount and phone, save QR or clear fallback instructions; receipt upload | Must |
| FR-08 | Receipt upload: validate file; persist reference privately; route order summary and receipt to private admin Telegram chat; manual review only | Must |
| FR-09 | Bot receipt fallback: same authenticated customer's pending order; explicit order selection when ambiguous or expired; accept photo or supported image document | Must |
| FR-10 | Admin bot actions: authorized approve/reject, transaction reference, reason on rejection; customer status notification; idempotent | Must |
| FR-11 | My Orders: order detail, payment state, fulfillment status; resume action | Must |
| FR-12 | Admin panel: product create/edit/activate/deactivate, stock adjustments, order queue, payment review, fulfillment update and payment configuration | Must |
| FR-13 | Low-stock alert and daily sales summary | Later if time permits |

## Screens
Catalog `/`; product `/products/[id]`; `/cart`; `/checkout`; `/payment/[id]`; `/orders`; `/orders/[id]`; `/admin` (products, orders, settings). Handle empty cart, loading, failed network, sold-out, expired order, rejected receipt, blocked bot notification, success and retry. Payment screen is not a generic success screen until admin verifies.

## Non-functional requirements
- Mobile first, Myanmar-first customer labels, English product names; 44px minimum touch targets; safe areas and accessible contrast. Fast catalog with optimized images.
- HTTPS, validated Telegram auth, ownership/role checks, input validation, private receipt storage/reference, upload size and rate limits, webhook secret validation, safe logs.
- No negative stock, duplicate checkout, double approval or duplicate transaction use. Price and merchant details snapshot for order consistency. Explicit recoverable failure state for external calls.
- Persist changes across browser reloads, server restarts and deploys. No local filesystem durability assumptions. Document backup and restore procedure before production.
- Track approval, rejection, stock edits and fulfillment audit events. Record timestamps in UTC; display Myanmar time.

## Acceptance criteria
- User opens shop through Telegram, adds two products, changes quantities and sees authoritative total.
- Cart and checkout draft persist across reload. Unpaid order resumes after KBZPay app switch.
- Both screenshot paths attach to correct order, never automatically confirm payment. Admin receives review details or can recover them from dashboard if notification fails.
- Two concurrent checkouts of last unit: only one reserves successfully. Duplicate request returns original order. Expiry releases reserved quantity exactly once; receipt under review does not expire automatically.
- Unauthorized users cannot read other's orders/receipts, change stock, approve or call forged callback. A stale or forged initData is denied.
- Approval is idempotent, requires verified unique transaction reference, decrements on-hand stock once; rejection is explained and permits appropriate resubmission.
- Historical order totals survive product price changes; expired payment receives manual exception handling.
- Admin can create/update inventory and complete fulfillment; user can view status even when bot messages fail.

## Client inputs still needed (not invented)
The Phase 2.1 catalog provides the initial five product identities, 10 ml prices and researched note data in the isolated development database. Remaining owner inputs are the approved product image assets/usage permissions, confirmed stock quantities, confirmation of the provisional YSL Y EDP variant, actual Wira logo, KBZPay merchant phone/name/QR, admin Telegram numeric ID, bot token, delivery coverage/fees, pickup availability, refund/cancellation/retention policy. See BUSINESS_RULES.md for provisional defaults. Until configured, use development-only placeholders and disable real checkout/payment where configuration is missing.
