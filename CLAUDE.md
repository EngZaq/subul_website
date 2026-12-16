# CLAUDE.md — Ramadan journey (Subul)

Read this file, `DESIGN.md` and `docs/PRODUCT.md` before any work. They are the source of truth.
If a request conflicts with them, stop and ask.

## What we are building
A mobile-first Arabic (RTL) web app that walks a person through Rajab, Sha'ban and Ramadan:
a few small daily acts of worship, raised gradually as they hold steady, with a human mentor
from the Subul team following each person. Open to everyone; brothers' and sisters' groups are separate.
Free, owned by Subul. Goal: people leave Ramadan with at least two new habits that last.

## Stack (do not add to it without asking)
- React 19 + Vite + TypeScript (strict), Tailwind CSS v4, shadcn/ui with RTL enabled (`"rtl": true`)
- Motion for animation, Lucide for icons, `adhan` for prayer times (computed on device)
- `vite-plugin-pwa` (installable, offline-first logging)
- Supabase: Auth (Google + email magic link over Brevo SMTP, Turnstile CAPTCHA), Postgres with RLS, Cron + Edge Functions for reminders
- Hosting: Cloudflare Workers with static assets (SPA mode). Tests: Vitest (rules), Playwright (flows), SQL tests for RLS

## Layout
```
src/lib/journey.ts       all journey rules (levels, nudges, months) — pure functions, fully tested
src/lib/supabase.ts      the single Supabase client (publishable key only)
src/features/<area>/     one folder per feature: today, onboarding, review, garden, mentor, admin
src/components/ui/       shadcn components (ours to edit)
supabase/migrations/     every database change, as a new timestamped file
db-tests/                RLS checks on plain Postgres (run.sh); port to pgTAP in supabase/tests during M0
docs/                    PRODUCT.md (what), BUILD_PLAN.md (order), SETUP.md (accounts)
```

## Commands
- `npm run dev` · `npm run build` · `npm test` (Vitest) · `npx playwright test`
- `npx supabase db reset` (local DB from migrations + seed) · `./db-tests/run.sh` (RLS checks) · `npx supabase test db` (pgTAP, after M0)
- `npx supabase db push` only after the human says "push to production".

## Security rules (non-negotiable)
1. **RLS on every table.** A new table ships in the same migration as its policies and an RLS test.
2. **Never** put the service-role key, database password or any secret in the frontend, the repo, logs or chat.
   Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` reach the browser. `.env*` stays in `.gitignore`.
3. Permissions are checked in the database, never only in the UI. Hiding a button is not security.
4. Mentors read **only** `mentor_group_summary()`. Never grant mentors access to raw logs or journals.
5. Roles and group membership change only through `admin_set_member()`.
6. SECURITY DEFINER functions: `set search_path = ''`, fully qualified names, explicit auth checks.
7. No user-generated content is ever shown to other users. No `dangerouslySetInnerHTML`. No external embeds.
8. Strict Content-Security-Policy, generated per environment into `dist/_headers` by `build/security-headers.ts`:
   self + Supabase + `challenges.cloudflare.com` for Turnstile only. The single exception is Cloudflare Web Analytics
   (`static.cloudflareinsights.com` script, `cloudflareinsights.com` connect), **production only**, never preview.
   No inline scripts. **Never add `'unsafe-inline'` (or any `unsafe-*`) and never widen the CSP. If a library needs it, stop and ask.**
9. Minimise data: display name, gender, WhatsApp (with stated purpose), Google email. Nothing else.
10. Before each release: RLS tests green, Supabase Security Advisor clean, `npm audit` reviewed.
11. **No personal data in URLs.** Names, emails, user or group IDs never go in paths, route params or query strings
    (analytics records page paths). Routes are fixed (`/`, `/start`, `/privacy`, `/onboarding`, `/today`, `/stumble`, `/mentor`)
    except public, non-personal shared ward links at `/w/:slug`; all other identifiers come from the session or app state.
    After sign-in, clear any token from the URL immediately.

## Settled technical decisions (researched 11 Dec 2026 — see the plan doc, "قرارات البحث")
- **Hosting:** Workers static assets, `wrangler.jsonc` with `"assets": { "directory": "./dist", "not_found_handling": "single-page-application" }`.
  `_headers` is generated into `dist/` at build time (see security rule 8) and applies to static assets only, which is all we serve.
- **shadcn/ui RTL:** `components.json` → `"rtl": true`, a `*-nova` style, then `npx shadcn@latest add direction` and wrap the app in
  `DirectionProvider dir="rtl"`. Pass `dir="rtl"` to portal content (Popover, Tooltip, Dialog). Calendar, Pagination, Sidebar need manual RTL fixes.
- **Email:** custom SMTP via Brevo (free 300/day). The built-in Supabase SMTP is for testing only (2/hour, team addresses only).
  After enabling SMTP, raise Auth → Rate Limits for emails to fit launch day.
- **Google sign-in:** `supabase.auth.signInWithOAuth({ provider: 'google' })` (implicit flow, SPA). Scopes: openid, email, profile only.
- **Web push:** VAPID, sent from a Supabase Edge Function with `jsr:@negrel/webpush` (Web Crypto, works in Deno). Never Node's `web-push`.
  iPhone receives push only after the app is added to the Home Screen (iOS 16.4+), so onboarding must guide installation first.
- **Offline logging:** write to IndexedDB first (`idb-keyval`), keep an outbox of upserts, flush on app open, `online` and `visibilitychange`.
  Safari has no Background Sync, so never depend on it. Upserts are idempotent (composite primary keys), so retries are safe.
  If the server rejects an old day (outside the today/yesterday window), keep it on the device and tell the person calmly.
- **Prayer times:** `adhan` with Jordan Awqaf parameters: `CalculationMethod.Other()`, `fajrAngle = 18`, `ishaAngle = 18`, `madhab = Shafi`.
  Check a full week against the official Awqaf timetable for Amman before launch; add per-prayer minute `adjustments` if they differ.
  Outside Jordan, use the device location with Muslim World League.
- **Quran text:** No full Quran in the app. Quran text, if shown, is Surah Al-Kahf only, verbatim from the official Tanzil file, pending reviewer approval.
- **Adhkar:** compiled by the team directly from hadith sources and approved by the reviewer; do not copy a published book's compilation.

## Content rules
- Every Quran verse, hadith or religious statement comes from the database, `approved = true`,
  with its source. Never write religious text into code, and never generate or paraphrase a hadith.
- Never tell a person they rose or fell in Paradise. Use the approved texts in PRODUCT.md ("الدرجات").
- Tone: warm, short, Jordanian-friendly Arabic. Never guilt, never shame, never compare people by name.

## UI rules
- Follow `DESIGN.md` exactly. RTL only: use logical classes (`ms-`, `pe-`, `start-`, `end-`), never `ml-`/`left-`.
- Mobile first (360px). Primary actions in the bottom third. Every screen has loading, empty, error and offline states.
- Logging a whole day must take under 60 seconds and work offline.

## Design skills
- **DESIGN.md is the only source for colors and fonts.** If any skill (Impeccable, Hallmark, frontend-design or another)
  suggests something that conflicts with DESIGN.md, DESIGN.md wins. Do not change DESIGN.md to fit a skill.
- **Impeccable:** allowed for its refine and review commands (critique, audit, polish, typeset, animate, and the like),
  always within DESIGN.md. **Never** run `/impeccable init` or `/impeccable document`: `docs/PRODUCT.md` and `DESIGN.md`
  are written and approved, and must not be regenerated or overwritten.
- **Hallmark:** used **only** when the human explicitly types `/hallmark audit <path>`. Never invoke it on your own,
  never use it to build or design screens, never apply its themes, and never generate AI images.

## How we work
1. Plan first (plan mode). Agree the plan with the human before writing code.
2. One feature per branch, small commits. Never "build the whole app".
3. Done means: tests pass, `npm run build` passes, checked on a real phone, RTL correct, dark mode correct.
   **Never merge into `main` unless CI is green on that branch** (`.github/workflows/ci.yml`; no branch protection on this plan, so this rule is the gate).
4. If something is unclear (rules, texts, design), ask — do not invent.
