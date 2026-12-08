# Business Rules

## Pricing and fulfillment
- Only 10 ml SKU units. `onHand` and `reserved` are nonnegative integers; `available = onHand - reserved`. Stock represents sellable 10 ml units, not raw bottle volume. Always enforce `reserved <= onHand`.
- Price and quantity validated server-side at checkout; amounts integer MMK. Snapshot SKU name/concentration, unit price, quantities, delivery fee, total and payment destination when order created. If cart price changes, show updated quote and require reconfirmation.
- Delivery/pickup are configurable. Do not assume a fee or coverage; enable only confirmed options. Missing required settings block checkout with understandable message. No fee added after payment.
- Draft cart does not reserve inventory. One active unpaid/review/rejected/exception order per customer; previously confirmed orders do not block a new purchase. Enforce concurrency in database (e.g. partial unique index or serialized per-user lock). Explicitly allow late-receipt exception on old orders through manual flow without silently binding to new order.

## Order state machine
- `PENDING_PAYMENT` -> `PAYMENT_REVIEW` when valid receipt reference saved before expiry.
- `PENDING_PAYMENT` -> `EXPIRED` at reservation deadline, or `CANCELLED` if customer explicitly cancels before receipt; release once.
- `PAYMENT_REVIEW` -> `CONFIRMED` upon manual verification of actual transfer, unique transaction reference and correct amount/destination; consumes reservation once and decrements onHand.
- `PAYMENT_REVIEW` -> `PAYMENT_REJECTED` with admin reason; reservation remains until original deadline or explicitly extended. Resubmit while valid -> `PAYMENT_REVIEW`. If deadline passed, release and route to `PAYMENT_EXCEPTION` for manual resolution rather than approving unavailable stock. Never automatically expire active review.
- Late receipt for `EXPIRED`/eligible `CANCELLED` order -> `PAYMENT_EXCEPTION`. Admin verifies and may atomically re-reserve available stock and confirm, or arrange refund/manual resolution. Never consume another order's reservation. Record manual outcome/reason; do not claim refund is automated.
- `CONFIRMED` -> `PREPARING` -> `SHIPPED` or `READY_FOR_PICKUP` -> `COMPLETED`. No ordinary cancellation or stock release after confirmed; corrections require explicit admin audit and policy.
- Default reservation: 30 minutes (provisional, configurable). Database time determines expiry. Lazy cleanup on relevant API/bot paths and before availability/checkout mutations; no in-memory timer as source of truth. Optional scheduled sweep later for proactive messages.

## Atomic operations
- Checkout: authenticated user + idempotency key; verify current cart and config, lock/serialize relevant records in stable order, reserve all or none, create order/items/reservation in one DB transaction. Return existing order for repeated request. Clear only purchased cart items after successful commit. Handle concurrency and retry boundedly.
- Receipt: verify owner/state, file type/size, durable private reference; use same service from Mini App and bot. Duplicate submissions/webhook updates should not create duplicate review/approval. Record attempt metadata; receipt may be replaced on rejection, preserving audit history. Treat payment screenshot as untrusted evidence.
- Approval: admin identity, exact amount verified in actual KBZPay history, normalize transaction reference and enforce uniqueness; atomic compare-and-set state, consume reservation, update stock and audit; repeated approve returns previous result. If amount mismatch or missing reference, keep review/exception until resolved.
- Expiry/cancel/stock edits: transactions; inventory cannot be reduced below current reservation; exactly-once release. Do not delete historical product/order records.
- External Telegram calls must happen outside inventory transactions. Persist notification intent and attempt status; bounded retries via accessible reconciliation/next requests. No reliance on server memory or promise after request returns. Admin dashboard remains source of truth if notification fails.

## Development payment simulation
- Simulation is permitted only when the database settings identify a development environment, live payment is disabled, and `paymentSimulationEnabled` is true. The database must reject production or simultaneous live/simulation configuration.
- Simulation orders and payments are clearly marked, show `စမ်းသပ်မှုသာဖြစ်သည် — ငွေအစစ်မလွှဲပါနှင့်`, never expose a real merchant QR, never reserve/decrement stock, and never contribute to revenue reporting.
- Test receipt upload and admin approval exercise the same ownership, file validation, allowlist, audit and idempotency paths. A stale approval action returns the current confirmed state; it never repeats the business mutation.

## Bot fallback and privacy
- Identify user from verified Telegram webhook update; in private bot chat only for receipt/PII. Ask for explicit order confirmation when more than one plausible order or late order. No blind attachment to arbitrary latest order.
- If admin has not started bot or has blocked messages, show delivery failure to admin via dashboard; payment record remains intact. Admin buttons use short opaque IDs, recheck authorization and state every time. Approve opens reference entry/confirmation if not already verified.
- Receipt references and customer phone/address private; never put public URL, bot token or receipt content in client logs. Retention period pending owner approval; define deletion and restricted access before production.
- Proposed MVP receipt storage: Telegram private admin chat + bot `file_id`/message ID in DB. If sending fails, do not claim screenshot stored unless durable copy exists; show retry and bot backup. Telegram is not an independent archival backup. Use private object storage if required for retention; no AWS for MVP.
