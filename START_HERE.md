# Start here — Wira Fragrance

Copy AGENTS.md and docs/ into the root of the local Git repository, open that repository in Codex, and paste the following prompt. These are planning files, not implemented application code.

## Phase 0 prompt
Read AGENTS.md and every file under docs/ before making changes. Build Phase 0 only from docs/TASKS.md. Inspect the current repository first; if it is empty, initialize a single Next.js App Router project with strict TypeScript, Tailwind CSS, shadcn/ui-compatible design tokens, Prisma for Neon PostgreSQL, grammY, Zod and Lucide React. Use compatible stable versions and follow their actual installed APIs. Do not add AWS, Docker, a separate Express server, or unnecessary dependencies.

Define the Prisma schema, migration constraints, development seed, server-only database/env modules, .env.example, health endpoint and minimal neutral-first app shell. Follow the business rules for stock, pricing, orders, reservations and payments. Seed only clearly marked fictional product examples. Do not invent real KBZPay credentials, delivery fees, admin IDs or production data. Do not attempt to connect to or mutate a real database without explicitly provided development configuration. Do not implement later phases yet.

Run available lint, typecheck, tests, schema validation and production build. Report actual commands/results, missing credentials and blockers. Update TASKS.md and README with local setup steps. Show a concise change summary and proposed commit message. Stop at the Phase 0 boundary; wait for my next instruction before proceeding to Phase 1.
