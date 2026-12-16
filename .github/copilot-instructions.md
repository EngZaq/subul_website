# Copilot instructions

## Sources of truth
- Read `CLAUDE.md`, `DESIGN.md`, and `docs/PRODUCT.md` before starting work.
- Follow their product, security, and design decisions. If a request conflicts with them or is unclear, stop and ask.
- `DESIGN.md` is the sole source for visual design. Design work is planned separately; do not redesign screens.

## Branches and changes
- Use one branch per task, based on the latest branch. Keep each change focused.
- Preserve unrelated work. Stage files by explicit path, for example `git add .github/copilot-instructions.md`; never use `git add -A`.
- Reuse existing components and design tokens. Do not introduce new colors, fonts, or UI patterns.
- Never claim a command, test, build, or feature works unless you ran the relevant command. Report the exact command and paste its real output; if you did not run it, say so.
- Do not merge into `main` unless CI is green on the branch.

## Security and privacy
- Never touch production systems or secrets: do not access, print, copy, commit, or deploy production credentials, data, or configuration.
- Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` may reach the browser. Keep `.env*` files out of Git.
- Enable RLS on every table. Add policies and an RLS test in the same migration as each new table.
- Enforce permissions in the database, not only in the UI. Mentors may read only `mentor_group_summary()`; roles and group membership change only through `admin_set_member()`.
- SECURITY DEFINER functions must set `search_path = ''`, use fully qualified names, and perform explicit auth checks.
- Never show one user's content to another. Do not use `dangerouslySetInnerHTML` or external embeds.
- Minimize personal data. Never put names, emails, user IDs, or group IDs in URLs; public, non-personal ward slugs at `/w/:slug` are the only route-parameter exception. Clear auth tokens from the URL immediately after sign-in.
- Do not treat hiding a UI control as authorization.

## Content
- All Quran, hadith, dua, and other religious text or claims must enter the database with `approved = false` and remain pending until the reviewer approves them. Render religious content only when `approved = true`, with its source.
- Never write religious text into application code. Never generate, paraphrase, or copy a hadith or a published adhkar compilation.
- Never imply that a person has risen or fallen in Paradise. Use only approved wording from `docs/PRODUCT.md`.
- Use short, warm, Jordanian-friendly Arabic. Never guilt, shame, or compare participants by name.

## RTL and design tokens
- The app is Arabic and RTL. Use logical CSS utilities such as `ms-`, `pe-`, `start-`, and `end-`; never use `ml-` or `left-`.
- Reuse existing shadcn components and the established RTL setup. Preserve RTL in dialogs, popovers, tooltips, and other portal content.
- Use only the semantic colors and approved fonts defined in `DESIGN.md`; do not add ad hoc hex values or typography.
- Gold is only for achievements; `sky` and `gold` are decorative, not text or focus colors. Use `sky-strong` for links and focus, and `gold-strong` for achievement text.
- Keep mobile-first sizing, touch targets of at least 48px, accessible focus states, and reduced-motion behavior.

## Content Security Policy
- CSP is generated per environment by `build/security-headers.ts`. Keep the existing strict policy and its allowlist unchanged.
- Never add inline scripts or any `unsafe-*` CSP source, and never widen the policy. If a dependency requires it, stop and ask.
- Cloudflare Web Analytics is the only exception: production only, never preview.

## Local validation
- Validate changes with the smallest relevant existing tests, lint, or build commands.
- Do not claim validation succeeded unless you ran it; include the actual output and identify anything not tested.
- Do not push database migrations or deploy to production.
