# Ramadan journey — Subul

Start here: `docs/SETUP.md` (accounts and machine), then open Claude Code in this folder.
Claude Code follows `CLAUDE.md`, `DESIGN.md`, `docs/PRODUCT.md` and `docs/BUILD_PLAN.md`.

Already in this kit and tested:
- `supabase/migrations/…_init.sql` — schema with Row Level Security on every table
- `db-tests/` — 33 security checks on plain Postgres (`db-tests/run.sh`)
- `src/lib/journey.ts` — the journey rules, with 17 Vitest tests
- `supabase/seed.sql` — draft habit catalog, hidden until the sharia reviewer approves it
