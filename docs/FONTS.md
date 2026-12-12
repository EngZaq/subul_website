# FONTS.md: how the fonts are served, and why

Read 12 Dec 2026 from the files in `fonts-incoming/` (gitignored, never committed).

## Thmanyah Sans (interface and numbers)
License: `LICENSE.pdf` and `ترخيص خط ثمانية.pdf` (same text; the Arabic one prevails).
- Allowed: commercial use in websites and applications; embedding in web apps "only as part of a
  compiled, packaged, or obfuscated product".
- Forbidden: modifying, editing, adapting or converting the font "in any way"; derivative works;
  hosting it "for download"; making it available so that users can "extract, download … or reuse
  the font independently as font files, including through web embedding". Anything not expressly
  allowed counts as forbidden (Arabic text: «أي نسخ أو تعديل أو استخراج أو إعادة حزم»).
- So: **no subsetting, no conversion.** We serve thmanyah's own `thmanyahsans-Regular.woff2`
  byte-for-byte, bundled under a hashed name in `/assets/`. Never link to it, never list it.
- Open question for Subul: any `@font-face` file can technically be fetched by a browser user.
  The license allows web-app embedding, but the "extract … through web embedding" clause is broad.
  A written confirmation (or a subsetting permission) from ask@thmanyah.com would settle both this
  and the size budget.

## Fouda Naskh (identity headings)
Bought by Subul; the license file is not available yet. Served exactly as delivered (`FoudaNaskh.ttf`,
95.7 KB raw). Arabic only (`unicode-range`), so digits and missing punctuation fall to Thmanyah.
When the license arrives: keep it private in the repo (not in `public/`), and check whether a WOFF2
subset is allowed (would cut it to about 30 KB raw).

## Amiri
Not loaded until a screen shows religious text (OFL, subsetting allowed then).

## Budget on Today (DESIGN.md: under 150 KB)
| File | Raw | On the wire (brotli) |
|---|---|---|
| thmanyahsans-Regular.woff2 | 77.8 KB | 76.9 KB (already compressed) |
| FoudaNaskh.ttf | 95.7 KB | 32.1 KB |
| **Total** | **173.5 KB** | **109 KB** |

Only one Thmanyah weight ships: Bold would add 79 KB (188 KB on the wire, over budget). Hierarchy comes
from size, color and Fouda. `font-synthesis: none` stops browsers faking a bold.
