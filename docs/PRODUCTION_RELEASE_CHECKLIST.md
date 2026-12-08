# Production Release Checklist

This checklist is intentionally incomplete until the owner approves production resources. Phase 5.1 prepares it; it does not launch production.

## Infrastructure and isolation

- [ ] Create or approve a separate production Neon project and branch in the intended Singapore region.
- [ ] Create a separate private production Object Storage bucket and credentials.
- [ ] Configure a separate Render production service or approved environment; verify Node `24.22.1`, build and start commands.
- [ ] Keep development/staging `DATABASE_URL`, direct migration URL, Object Storage credentials, Telegram bot/webhook and `APP_URL` separate from production.
- [ ] Verify Render dashboard commit, runtime, environment names, health-check path and logs with owner access.

## Environment and security

- [ ] Run `npm run env:production-check` against the intended production environment.
- [ ] Confirm `DEPLOYMENT_ENV=production`, HTTPS `APP_URL`, valid admin IDs/chats, direct migration URL and random scheduler secret.
- [ ] Confirm all real environment files remain ignored and `.env.example` contains placeholders only.
- [ ] Recheck dependency advisories and approve any documented exception or safe patch before launch.
- [ ] Complete the proposed Git history cleanup decision before putting real credentials in production.

## Data, payment and operations

- [ ] Review migrations, run `prisma migrate status`, and take an encrypted database/object backup.
- [ ] Perform an isolated restore drill and record row, inventory, order, payment and object checks.
- [ ] Owner confirms catalog names, prices, stock, bottle-image usage and receipt retention.
- [ ] Owner confirms the real KBZPay account and QR privately; keep live payment disabled until this checklist is approved.
- [ ] Run two-admin acceptance and customer denial tests with the production bot only after the production webhook is approved.
- [ ] Activate the scheduler only after staging worker and monitoring checks pass.

## Rollback

- [ ] Record the previous approved application commit and migration status.
- [ ] Disable the scheduler before application rollback.
- [ ] Roll back the web service to the previous approved commit without resetting the database.
- [ ] Re-run health, webhook, admin authorization and order/payment state checks.
