# Owner Acceptance Test

Use the development bot and the Render staging URL only. Do not transfer real money or upload a real customer receipt.

## Telegram identity

1. From each allowlisted private admin account, send `/start`, `/myid` and `/admin_test`.
2. Open `/admin` or the bot's admin button. Both approved admins should reach the same Admin Mini App.
3. From a normal customer account, confirm `/admin` and Admin API actions are denied.
4. Open Shop, reload the Mini App, and confirm authentication finishes or shows a retryable Myanmar error.

## Catalog and inventory

1. In Admin, create a product draft. It must start inactive with zero stock.
2. Edit metadata, upload a harmless development image, replace it, and confirm the old image is no longer used.
3. Add inventory with a reason; review the movement history.
4. Activate and deactivate the draft. Confirm only active products appear to customers.

## Development payment simulation

1. Confirm settings show simulation enabled and live payment disabled.
2. As a customer, create a test order and upload a harmless test image.
3. As an admin, review the exact test amount and approve using a clearly marked test transaction reference.
4. Repeat the approval action. It must be idempotent and show the current confirmed state.
5. Confirm test orders do not reduce stock or revenue.
6. Test rejection, duplicate reference, expired order recovery and receipt access using disposable data only.

## Multiple administrators and worker

1. From both private allowlisted administrator accounts, receive the same disposable payment-review notification.
2. Have one administrator approve the simulated payment, then have the second administrator repeat the stale action. Confirm no duplicate state transition or inventory deduction and confirm the acting administrator is recorded.
3. Run one staging `npm run worker:run` execution after the deployed commit is verified. Confirm a failed notification can be retried, an eligible unpaid reservation is released, and `PAYMENT_REVIEW`/`PAYMENT_EXCEPTION` orders are not released.
4. From an ordinary customer account, confirm `/admin`, cross-user order access, private receipt access and the worker endpoint are denied.

## Before production approval

- Confirm all five product variants, prices, stock counts and image permissions.
- Confirm the merchant account/QR and receipt retention policy.
- Confirm Render uses Node 24.22.1 and the intended environment values; run `npm run env:production-check` without printing values.
- Confirm staging uses separate Neon/Object Storage/Telegram resources and `DEPLOYMENT_ENV=staging`; production must use a separate approved set.
- Run the staging `npm run worker:run` schedule once and confirm expired unpaid reservations release while payment-review orders remain untouched.
- Complete backup/recovery rehearsal and final-stock concurrency on a disposable Neon branch.
- Confirm the isolated concurrency suite passes before enabling live payment.
- Keep `paymentEnabled=false` until all of the above is approved.
