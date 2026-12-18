# DESIGN.md — Ramadan journey (Subul)

Calm, warm, full of small details. Apple's space and clarity; Disney's small moments of joy;
Subul's identity: navy, sky, paper, Arabic calligraphy. Never a game, never noisy, never childish.

## Feeling, in three words
هادئ · دافئ · بيكبر معك  (calm · warm · grows with you)

## Color tokens
| Token | Light | Dark | Use |
|---|---|---|---|
| `--ink` | `#133E6D` (Subul navy) | `#E8EEF5` | headings, primary text accents |
| `--text` | `#1D2F45` | `#E6E9EE` | body text |
| `--muted` | `#52667C` | `#9AA8B8` | secondary text |
| `--paper` | `#F2F1EA` | `#0F1B2A` | page background |
| `--surface` | `#FFFFFF` | `#16263A` | cards |
| `--line` | `#DFDDD0` | `#26384E` | hairlines |
| `--sky` | `#89C6D1` | `#5FA9B6` | decoration only: progress fills, illustration accents. Never text, never focus |
| `--sky-strong` | `#327480` | `#5FA9B6` | links and focus rings (≥ 4.5:1 on surface and paper) |
| `--growth` | `#1F7A4D` | `#4CB383` | kept days, the garden, completion |
| `--growth-soft` | `#E4F1E8` | `#173528` | garden card background |
| `--gold` | `#B8862B` | `#D9AE57` | achievements ONLY, decoration only (badge fills, icons, accents). Never text |
| `--gold-strong` | `#886320` | `#D9AE57` | gold text on achievement cards (≥ 4.5:1 on gold-soft) |
| `--gold-soft` | `#F7EDD8` | `#3A2E17` | achievement card background |
| `--danger` | `#A63A2B` | `#E07A6A` | real errors only — never for a missed day |

Rules:
- Gold appears only when something was achieved. If gold is everywhere, it means nothing.
- A missed day is never red. Missed and incomplete states use `--line` and dashed outlines.
- Contrast: body text ≥ 4.5:1 on its background in both modes.
- `--sky` and `--gold` are decoration only (light mode: 1.9:1 and 2.8:1, too low for text). Links and focus rings use `--sky-strong`;
  gold text uses `--gold-strong`. Focus rings are drawn at full strength, never faded.

## Typography (Subul's approved fonts)
| Role | Font | Rules |
|---|---|---|
| Identity: headings, day number, "يومك محفوظ", month names | **Fouda Naskh** (`Foda Naskh W05`, Subul's font) | 24px and up only. One weight. Arabic only: it has no Latin letters and lacks « » — – [ ] @ ﷺ, so never put those characters in Fouda text. Its Western digit glyphs are drawn as Arabic-Indic, so **never set numbers in Fouda**. Subul owns a license (keep the license file in the repo, private). |
| Interface and body text | **Thmanyah** (خط ثمانية) | Free for websites and apps under its license; files may not be offered for download, so self-host only as a web font. Fallback: IBM Plex Sans Arabic (OFL). |
| Hadith and other religious quotes | **Amiri** Regular / Bold (OFL 1.1) | Load lazily, only on screens that show a quote. Full tashkeel. Quran verses: Amiri Quran (OFL) once confirmed. |
- Ship every font as subset WOFF2, self-hosted, `font-display: swap`. Budget: under 150 KB of fonts on the Today screen.
- Scale (px): 12 · 14 · 16 (body) · 20 · 24 · 32 · 44 (day number). Line height 1.7 for Arabic body, 1.3 for Fouda headings.
- Numerals: Western (0123) everywhere (Zaid's decision). All numbers, including the 44px day number, are set in Thmanyah with `font-variant-numeric: tabular-nums`; a Fouda word may sit beside them.

## Space, shape, touch
- 4px grid. Card padding 16. Section gap 24. Screen side padding 16.
- Radius: 12 cards, 999 pills and the big check, 8 inputs.
- Touch targets ≥ 48px. The main action sits in the bottom third of the screen.
- One primary button per screen.

## Motion
- Durations: 150ms (tap), 250ms (state), 600ms (celebration). Easing: `cubic-bezier(0.2, 0.8, 0.2, 1)`.
- Respect `prefers-reduced-motion`: replace movement with fades.
- Haptics: `navigator.vibrate(10)` on tap where supported. Sound: on by default, quiet, natural sounds and short recorded voice only, no music. Mute toggle on Today. Respects the iPhone silent switch.

## Screen hierarchy: Today (the screen people see 90 times)
1. Greeting by time of day + name (small, muted).
2. "اليوم 14 من رحلتك" (large) and "باقي على رمضان 46 يوم" (small).
3. Garden card: what is left to complete the day ("باقيلك عادة وحدة ويكتمل يومك") with a progress bar.
4. Five prayers as five round chips (on time / late / missed / jamaah / excused for sisters).
5. Active habits as rows with a round check at the end.
6. Weekly challenge chip (gold-soft) when one is active.
7. Quiet text link: "اليوم صعب؟ خفّف للحد الأدنى".
Never more than this on Today. Everything else lives one tap away.

## Moments
| Moment | Treatment |
|---|---|
| Tap a habit | check draws in (150ms), light haptic |
| Day complete | full-card moment: a new leaf grows (600ms), "يومك محفوظ", then today's message unfolds as a gift |
| Level up | the only big celebration: plant grows a stage, gold accent, the approved text for that habit |
| Level down | calm card, no animation, the approved "سدّدوا وقاربوا" text |
| Return after a break | "العائد" badge in gold, welcome text, no mention of missed days |
| Milestone (7/21/40) | gold-soft card reminding them of the reward they promised themselves |

## The garden
Each active habit is a plant: seed → sprout → sapling → tree, and it bears fruit in Ramadan.
Plants never wilt or die. A quiet plant simply stops growing. Illustrations: flat, two-tone, Subul colors.

## Progressive reveal
Features appear when they matter (week 1: garden, three habits, reward promise; week 2: review and challenges;
badges only when earned; Sha'ban: group race, companions, collective goal; Ramadan: Ramadan mode).
Never show an empty badge shelf or a locked feature list.

## Voice
Short, warm, second person, Jordanian-friendly Arabic. Examples:
- Yes: "يومك محفوظ" · "باقيلك عادة وحدة" · "رجعت، وهذا أهم من أي يوم فاتك"
- No: "فاتك 3 أيام!" · "أنت متأخر" · "سجّل الآن قبل فوات الأوان"
Religious texts are shown exactly as approved, with their source, in the Naskh face.

## Mentor screens
Same identity, simpler. One list sorted by days since last log, with a status dot (red 4+ days, amber 2–3, green). These colors exist only on mentor screens; participants never see red,
each row: name, small status dot, levels, "راسله" button that opens WhatsApp with a prepared message.
