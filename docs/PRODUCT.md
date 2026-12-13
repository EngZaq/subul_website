# PRODUCT.md — what the app does

The full concept lives in the team's planning docs; this file is the build-ready summary.

## Principles
1. The minimum is the plan: a tiny daily minimum per habit keeps the day "kept".
2. Gradual: nobody moves up without a steady week, and only with their consent.
3. Bends, never breaks: no streak resets; a missed day returns you to the minimum.
4. Compare with yourself only: no public ranking of people.
5. One minute a day to log, offline.
6. Privacy and sincerity: journals, secret deeds and the "habit I'm leaving" are visible to their owner only.
7. A human behind the screen: every participant has a named mentor. Participant screens never mention mentors
   or promise contact; the privacy page says plainly who on the team sees what.
8. Brothers and sisters are fully separate.
9. Fewer inputs: one reminder, then quiet.

## Season (see `SEASON` in src/lib/journey.ts)
Rajab = month of planting (start with 3 habits) · Sha'ban = month of watering (raise levels, up to 5 habits) ·
Ramadan = month of harvest · two weeks of Shawwal to hold steady.

## Roles
Participant · Mentor (leads 12–15 of the same gender, ~10 min/day) · Admin (2 people) · Reviewer (approves all religious text, offline).

## Participant flow
0. Welcome page at `/` for signed-out visitors (signed-in people and the installed app go straight on). Sign-in is at `/start`.
1. Sign in (Google or email link, Turnstile). On iPhone, guide Add to Home Screen before asking for notifications. Display name, «شب» / «بنت», «رقم الهاتف (واتساب)» (required), with «ليش بنطلب رقمك؟» linking to the privacy page.
1b. Letter from Subul (`public_texts.subul_letter`, approved only, m/f forms), shown once before the questions; skipped while unapproved.
2. Six questions about where they are today → app suggests 3 habits and levels; they can change them.
3. "After which prayer will you log your day?" → sets the reminder anchor.
4. "When you hold steady for a week, how will you reward yourself?" → stored, shown at milestones.
5. Letter to self (opened on the first night of Ramadan). Install-to-home-screen guide.
6. Daily: Today screen (DESIGN.md). Yesterday can be logged until noon.
7. Weekly: review per habit → suggestion from `weeklySuggestion()` → the person decides.

## Prayers
Five daily chips: on time · late · missed · jamaah (brothers) · excused (sisters; no reason asked, hidden from everyone).
Prayers are tracked and shown as progress over time; they have no levels. The database rejects "excused" for brothers and "jamaah" for sisters.

## Habits and levels
Catalog in `supabase/seed.sql`, all unapproved until the reviewer signs off. Each habit has a minimum (level 0) and 3 levels.
"عادة بدي أتركها" is private: owner-only, never in any summary.

## Rules (implemented and tested in src/lib/journey.ts)
- Day kept: every active habit done at least at its minimum (hard-day button sets all to minimum).
- Up: 5+ of 7 days at the current level. Down: 2 or fewer kept days. Otherwise stay. Always the person's choice.
- New habit: both of the last two weeks kept 5+ days on every active habit, within the month cap (3 / 5 / 8).
- Nudges: 1 missed day → nothing; 2–3 → gentle push; 4+ → mentor WhatsApp. Return after 4+ → "العائد".
- Milestones: runs of 7, 21, 40 kept days, plus the end of each month.

## Motivation (no points on worship, no public ranking)
- Garden: each habit a plant that grows by level and fruits in Ramadan; never dies.
- Day complete → today's approved message unfolds as a gift.
- Level-change texts (approved by the reviewer before use):
  | Case | Text | Source |
  |---|---|---|
  | Up, Quran | «اقرأ وارتقِ ورتّل كما كنت ترتّل في الدنيا، فإن منزلتك عند آخر آية تقرؤها» | Abu Dawud, Tirmidhi |
  | Up, prayer/sunan | «عليك بكثرة السجود، فإنك لن تسجد لله سجدة إلا رفعك الله بها درجة...» | Muslim |
  | Up, general | «إذا تقرّب العبد إليّ شبرًا تقرّبت إليه ذراعًا» | Bukhari, Muslim |
  | High aim | «فإذا سألتم الله فاسألوه الفردوس» | Bukhari |
  | Down | «سدّدوا وقاربوا» | Bukhari |
  | Return | «أحبّ الأعمال إلى الله أدومها وإن قلّ» | Bukhari, Muslim |
  Never state or imply a person's rank in Paradise.
- Competition that touches the heart:
  1. «سبق المفرّدون»: private share of people you were ahead of at Fajr (`fajr_ahead_share`, hidden under 30 people).
  2. Collective goal (e.g. group khatma) with a per-person daily cap (`goal_total`).
  3. Group race by share of kept days, same-gender groups only (`group_race`).
  4. «استهموا عليه»: first-row jamaah challenge for brothers.
  5. Weekly story of the Companions' competition in good deeds.
  6. «بيني وبين الله»: secret deeds, counted nowhere.
  7. Weekly prompt to make dua for a member of your group without names («ولك بمثل», Muslim).
- Reward yourself: the person writes their own reward on day 1; reminded at milestones.
- Progressive reveal: see DESIGN.md.

## Making logging a habit
Anchor to a prayer; reminder only if not logged; install to home screen; cohort start with a daily count
on the WhatsApp channel; yesterday until noon; first week has a personal welcome from the mentor.
Later: Quran page and adhkar inside the app so finishing them logs the habit automatically.

## Mentor
Only `mentor_group_summary()`: name, days since last log, days logged in 14, active non-private levels,
WhatsApp only if the member agreed. Sorted by days since last log. "راسله" opens WhatsApp with a template.

## Privacy
Collect: display name, gender, WhatsApp (the team sees it and a short summary; the privacy page states this), Google email (weekly email).
The number is visible to the person's mentor by default (no separate opt-in); the privacy page at `/privacy` is linked from sign-in,
from under the phone field and from the welcome page.
Delete-my-account removes everything (`delete_my_account`). Privacy page in plain Arabic.
Journals are stored server-side, owner-only by RLS; the privacy page says that admins with database access
could technically reach them.

## Success metrics
Share still logging on days 2, 7, 14, 30 · share who raised a habit above its minimum by end of Sha'ban ·
share of 4-day-quiet people who returned within a week of the mentor's message · share active one month after Ramadan.
