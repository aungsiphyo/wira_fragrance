# Wira Fragrance — Agent Instructions

## Mission
Build a Myanmar-first Telegram Mini App for selling authentic branded perfume in 10 ml decants. Deliver a small working MVP, not a feature-heavy marketplace. The owner manually verifies KBZPay transactions and manages stock/fulfillment. No AWS for this release.

## Source of truth
Read `docs/SRS.md`, `docs/BUSINESS_RULES.md`, `docs/SYSTEM_DESIGN.md`, `docs/DESIGN_SYSTEM.md`, and `docs/TASKS.md` before editing. Business rules govern state and money; design system governs UI. If documents conflict, report it and choose the safest reversible option; never invent merchant details or production data. Record changes in the relevant doc.

## Stack and constraints
- One Next.js App Router application, TypeScript strict mode, Tailwind CSS, shadcn/ui, Lucide React, Zod, Prisma + Neon PostgreSQL, grammY, optional Zustand for transient UI only.
- Render web service (Singapore if available), Telegram HTTPS webhook, GitHub auto deployment. No separate Express service, Redis, AWS, Docker, microservices, or paid dependencies required for development.
- Use compatible stable package versions; follow installed versions' official APIs and lock dependencies. Do not blindly upgrade an existing repository.
- Server components by default; client components for interactions. Separate server-only modules from client bundles. Keep business logic in services, not route handlers or React components.
- Database is authoritative for cart, orders, prices, payment state, and inventory. All MMK amounts are integer kyat; never use floating point or trust client totals.
- Validate Telegram initData server-side (signature and freshness); never trust initDataUnsafe or a submitted Telegram user ID. Use secure server-issued sessions; every resource operation checks ownership/role. No production auth bypass.
- Admins are allowlisted by numeric Telegram user ID; verify permissions for both UI/API and bot callbacks. Keep tokens, connection strings and payment receipt access server-side. Do not log PII, tokens, initData, or receipt contents.
- Do not mark a payment paid based on screenshot alone. Atomic, idempotent checkout, reservation, approval and expiry. No negative stock. Preserve order price snapshots and audit changes.
- No local filesystem as durable upload storage. Do not include real payment details or fake payment QR in production. Sample products are explicitly labeled; production seed must be deliberate.

## Workflow
1. Inspect repository and existing files before making changes; do not overwrite unrelated work.
2. Work on exactly one phase from TASKS.md per request. First state concise plan and assumptions.
3. Implement the smallest vertical slice; add tests for applicable business rules. Do not silently skip a failed check.
4. Run lint, typecheck, tests, and build where possible; record actual results and blockers. Never claim real Telegram/Neon/KBZPay testing without credentials and execution.
5. Update TASKS.md and README with commands, environment variables, remaining work. Provide a proposed commit message; do not push/deploy or commit secrets without explicit authorization.
6. Stop at the requested phase boundary. Avoid architecture churn, overengineering and unrelated refactors.

## Visual rules
Neutral white/gray/black first; burnt red #7E2A04 only for meaningful accents and primary actions. Preserve original brand assets. No large red backgrounds, gradients, decorative animations or oversized hero. Myanmar-first UI and mobile accessibility are mandatory.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
