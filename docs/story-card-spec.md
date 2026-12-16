# story-card-spec.md — Instagram story card (task C3)

Source of truth for the shared-ward story card. Implement it literally. Design reference: `design/ward/story-card.html` (navy variant).
If anything here conflicts with the mockup, this file wins.

## Output
- One PNG, exactly **1080 × 1920**, drawn client-side on a `<canvas>` (or `OffscreenCanvas`) after «أتممت الورد».
- Nothing is uploaded. No network request is made to draw or share the card.
- Share: `navigator.share({ files: [new File([blob], 'subul-ward.png', { type: 'image/png' })] })` when `navigator.canShare({ files })` is true; otherwise download the file with an `<a download>`.
- Button that triggers it: «شارك على الستوري» on `/w/:slug`, done state only.

## Privacy (hard rules)
- Never draw a name, email, phone, user id, or the slug.
- The university line appears only when the server says that university has **≥ 10** completers of this ward. Otherwise it is not drawn and nothing moves.

## Fonts
- Before drawing: `await Promise.all([document.fonts.load('88px "Fouda Naskh"', title), document.fonts.load('180px "Thmanyah"', '0123456789,')])`.
- Use the same font-family names the app already registers in `src/index.css` (adjust the names above to match; do not add new font files).
- Fouda is for the ward title only. If the title contains any digit (`/[0-9٠-٩]/`), draw the whole title in Thmanyah at the same size.
- Everything else is Thmanyah Regular. Never set a bold weight (`font-synthesis` does not apply to canvas, so just don't ask for bold).

## Canvas setup
```ts
ctx.direction = 'rtl';
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
const X = 540; // every text element is centered on x = 540
```
Every `y` below is the **vertical center** of the element.

## Layout (navy, the only variant we ship)

| # | Element | Content | Font / size | Color | Center y | Notes |
|---|---|---|---|---|---|---|
| 0 | Background | full bleed rect 0,0,1080,1920 | — | `#133E6D` | — | solid, no gradient |
| 1 | Logo | interim: the word «سُبُل» | Fouda 56px | `#F2F1EA` | 320 | replaced by the SVG logo (box 420,280,240,80) when it arrives |
| 2 | Date | e.g. «الأحد 20 كانون الأول» | Thmanyah 32px | `#9AA8B8` | 416 | built from the fixed arrays below, never `Intl` (locale output varies) |
| 3 | Ward title | `ward.title` | Fouda 88px | `#F2F1EA` | 520 | if `measureText` width > 960 → 72px; still > 960 → split at the nearest space to the middle, two lines at 72px, centers 474 and 568 |
| 4 | Plant + path | SVG below | — | see SVG | box x 290, y 620, 500 × 400 | `ctx.translate(290, 620)` then fill each `Path2D` |
| 5 | Line 1 | by gender, table below | Thmanyah 48px | `#F2F1EA` | 1080 | |
| 6 | Big number | `N` formatted `new Intl.NumberFormat('en-US').format(N)` → `1,240` | Thmanyah 180px | `#D9AE57` | 1210 | Western digits always. The number appears **once** on the card |
| 7 | Line 2 | «أتمّوا هالورد» | Thmanyah 48px | `#F2F1EA` | 1350 | |
| 8 | University | «من {universityName}: {count}» | Thmanyah 36px | `#4CB383` | 1424 | only if count ≥ 10; if width > 960 → 30px |
| 9 | Domain | `subul.app` (constant `STORY_DOMAIN`, domain TBD) | Thmanyah 28px | `#9AA8B8` | 1520 | |

Safe zone: everything important sits between y 250 and y 1580 (Instagram covers the top 250 and the bottom 340). Do not draw anything below 1560.

### Line 1 by gender
| profile gender | Line 1 |
|---|---|
| `male` | «إنت واحد من» |
| `female` | «إنتِ وحدة من» |
| unknown / null | «معك» |

### Date arrays
```ts
const DAYS = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت']; // getDay() index
const MONTHS = ['كانون الثاني','شباط','آذار','نيسان','أيار','حزيران','تموز','آب','أيلول','تشرين الأول','تشرين الثاني','كانون الأول'];
// `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}` using the ward's date in Asia/Amman
```

### Plant + path (viewBox 0 0 500 400, draw at translate(290, 620))
```
fill #89C6D1  M476 286 C420 278, 376 294, 336 312 C304 326, 276 332, 248 318 C278 346, 314 340, 348 324 C386 306, 424 294, 476 298 Z
fill #4CB383  M244 330 L254 330 L254 114 L244 114 Z
fill #4CB383  M244 276 C198 276, 168 250, 168 220 C206 220, 244 244, 244 276 Z
fill #4CB383  M254 244 C300 244, 330 218, 330 188 C292 188, 254 212, 254 244 Z
fill #4CB383  M244 202 C204 202, 180 180, 180 156 C212 156, 244 176, 244 202 Z
fill #4CB383  M254 172 C294 172, 318 150, 318 126 C286 126, 254 146, 254 172 Z
fill #D9AE57  circle cx 249 cy 96 r 24
```

## Code shape
- `src/lib/storyCard.ts`: pure helpers `line1For(gender)`, `formatCount(n)`, `formatDate(date)`, `titleFont(title)` and `drawStoryCard(ctx, data)`. `data = { title, count, gender, date, university?: { name, count } }`. No Supabase calls inside.
- The page passes data it already has from the completion response. No new query for the card.

## Acceptance (paste the raw output of each)
1. `npm run typecheck && npm run lint && npm test && npm run build` all pass.
2. Unit tests in `src/lib/storyCard.test.ts`: the 3 genders, `formatCount(1240) === '1,240'`, a title with a digit falls back to Thmanyah, `formatDate` gives «الأحد 20 كانون الأول» for 2026-12-20, university hidden at 9 and shown at 10.
3. An e2e or vitest check that the produced blob decodes to exactly 1080 × 1920.
4. Save one generated PNG to `design/ward/generated-card.png` so it can be compared with the mockup.
