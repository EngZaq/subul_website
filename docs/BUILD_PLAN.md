# BUILD_PLAN.md — build order

Each milestone is one branch, planned first, merged only when its "done when" list is true.
Public launch target: no later than 15 Rajab (≈ 24 Dec 2026). Cadre tries the app first.

## M0 — Foundation
- Vite + React + TS strict, Tailwind v4, shadcn init with `--rtl`, Motion, Lucide, vite-plugin-pwa, Vitest, Playwright.
- Copy `src/lib/journey.ts` and its tests in; `npm test` green.
- Supabase CLI linked; apply `supabase/migrations` and `seed.sql` locally; `db-tests/run.sh` green; port its checks to pgTAP under `supabase/tests`.
- DESIGN.md tokens as CSS variables (light + dark); fonts self-hosted; `public/_headers` with strict CSP.
- Deploy to Cloudflare Workers static assets (preview + production), Cloudflare Web Analytics on.
- On the real Supabase project, confirm `delete_my_account()` can delete from `auth.users`; if not, move it to an Edge Function using the admin API.
Done when: an empty RTL home page installs on a phone, works offline, and all tests pass.

## M1 — Sign in and onboarding
Google (start Google brand verification on day 1: it can take days) + email link over Brevo SMTP, Turnstile, profile creation, six questions → three habits, reminder anchor,
reward promise, letter to self, install guide.
Done when: a new person reaches Today in under 3 minutes on a phone.

## M2 — Today (the core)
Prayers (adhan with Awqaf 18°/18°, verified against the official timetable), habits, hard-day button, yesterday-until-noon, IndexedDB outbox + sync on open/online, day-complete moment,
today's message reveal.
Done when: a full day logs in under 60 seconds, offline, and syncs on reconnect.

## M3 — Mentor and admin
Mentor list from `mentor_group_summary()`, "راسله" WhatsApp templates; admin screens to create groups
and assign members via `admin_set_member()`; admin edits content and approves habits.
Done when: the RLS tests plus manual tries prove a mentor sees only his group's summary.

## M4 — Weekly review
Per-habit suggestion from `weeklySuggestion()`, consent, level change, approved texts; new-habit unlock.

## M5 — Garden and progress
Garden stages, 90-day map, before/after answers, badges (including "العائد"), milestones and reward reminder.

## M6 — Reminders
Web push (VAPID, `jsr:@negrel/webpush`, subscriptions in `push_subscriptions`) via Supabase Cron + Edge Function every 15 minutes; only people who have not logged;
anchored to their chosen prayer; gentle push at 2 quiet days; daily count for the WhatsApp channel.

## M7 — Sha'ban features
Collective goal, «سبق المفرّدون», group race, weekly challenge + story, dua-for-a-brother prompt,
Quran page in-app (Tanzil Uthmani text, verbatim, credited) with auto-logging.

## M8 — Ramadan mode
Khatma planner, last ten nights, fruiting garden, letter to self opens on the first night.

## Before every production release
- [ ] `npm test`, Playwright, and `supabase test db` all green
- [ ] Supabase Security Advisor: no warnings
- [ ] A fresh Claude session reviews the diff for security only
- [ ] Manual check on one iPhone and one Android, light and dark
- [ ] Weekly backup exported and a restore tried once
