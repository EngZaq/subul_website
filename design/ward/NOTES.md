# NOTES.md — Exact Measurements (`story-card.html` & `ward-page.html`)

## 1. `story-card.html` (`1080×1920`, `position: absolute`, centered on `x=540`)

| Element | x, y, w, h | Font | Size | Line-height | Token + Hex | Alignment | Max chars before wrap/shrink |
|---|---|---|---|---|---|---|---|
| Card canvas | `x:0, y:0, w:1080, h:1920` | — | — | — | `--ink` `#133E6D` / `--paper` `#F2F1EA` | — | — |
| Logo box | `x:420, y:280, w:240, h:80` | Thmanyah | `24px` | `80px` | `#16263A` + `#D9AE57` (navy) / `#FFFFFF` + `#886320` (paper) | Center | 14 |
| Date | `x:90, y:392, w:900, h:48` | Thmanyah (`tabular-nums`) | `32px` | `48px` | `--muted` `#9AA8B8` (navy) / `#52667C` (paper) | Center | 28 |
| Ward title | `x:60, y:460, w:960, h:120` | Fouda Naskh (no digits) | `88px` (shrinks to `72px` >18 chars) | `1.3` | `--paper` `#F2F1EA` (navy) / `--ink` `#133E6D` (paper) | Center | 18 |
| Plant + path SVG | `x:290, y:620, w:500, h:400` | SVG paths | — | — | Path `#89C6D1`; plant `#4CB383` / `#1F7A4D`; fruit `#D9AE57` / `#886320` | Center | — |
| Line 1 | `x:90, y:1050, w:900, h:60` | Thmanyah | `48px` | `60px` | `--paper` `#F2F1EA` (navy) / `--text` `#1D2F45` (paper) | Center | 20 |
| Big number | `x:90, y:1110, w:900, h:200` | Thmanyah (`tabular-nums`) | `180px` | `200px` | `--gold` `#D9AE57` (navy) / `--gold-strong` `#886320` (paper) | Center | 9 |
| Line 2 | `x:90, y:1320, w:900, h:60` | Thmanyah | `48px` | `60px` | `--paper` `#F2F1EA` (navy) / `--text` `#1D2F45` (paper) | Center | 18 |
| University line (`>=10`) | `x:90, y:1400, w:900, h:48` | Thmanyah (`tabular-nums`) | `36px` | `48px` | `--growth` `#4CB383` (navy) / `--growth` `#1F7A4D` (paper) | Center | 32 |
| Domain | `x:90, y:1500, w:900, h:40` | Thmanyah | `28px` | `40px` | `--muted` `#9AA8B8` (navy) / `--muted` `#52667C` (paper) | Center | 24 |

## 2. `ward-page.html` (`390×844`, 4px grid, `position: absolute`)

| Element | x, y, w, h | Font | Size | Line-height | Token + Hex | Alignment | Max chars before wrap/shrink |
|---|---|---|---|---|---|---|---|
| Frame | `x:0, y:0, w:390, h:844` | — | — | — | `--paper` `#F2F1EA` / `#0F1B2A` | RTL | — |
| Ward title | `x:16, y:16, w:358, h:36` | Fouda Naskh | `28px` | `36px` | `--ink` `#133E6D` / `#E8EEF5` | Right | 24 |
| Sub-line | `x:16, y:64, w:358, h:28` | Thmanyah | `16px` | `28px` | `--muted` `#52667C` / `#9AA8B8` | Right | 46 |
| Video box (9:16) | `x:111, y:108, w:168, h:298` | Thmanyah | `14px` | `1.4` | `--surface` `#FFFFFF` / `#16263A` + `#89C6D1` bar | Center | 22 |
| Amiri ward box | `x:16, y:424, w:358, h:112` | Amiri | `20px` | `1.8` | `--surface` `#FFFFFF` / `#16263A` + `--text` `#1D2F45` / `#E6E9EE` | Right | 44 |
| Primary CTA | `x:16, y:716, w:358, h:48` | Thmanyah | `16px` | `48px` | `--ink` `#133E6D` / `#E8EEF5` | Center | 24 |
| Quiet journey link | `x:16, y:776, w:358, h:48` | Thmanyah | `14px` | `48px` | `--sky-strong` `#327480` / `#5FA9B6` | Center | 24 |
| Quick sign-in sheet | `x:0, y:412, w:390, h:432` | Fouda + Thmanyah | `24px` / `16px` | `1.3` / `48px` | `--surface` `#FFFFFF` / `#16263A` | Right / Center | 24 |
| Completed card | `x:16, y:76, w:358, h:540` | Thmanyah (`tabular-nums`) | `24px` / `20px` | `44px` / `36px` | `--gold-soft` `#F7EDD8` / `#3A2E17` + `--gold` `#B8862B` / `#D9AE57` | Center | 34 |
| Done plant SVG | `x:60, y:88, w:270, h:216` | SVG paths | — | — | `#89C6D1`, `#1F7A4D`/`#4CB383`, `#B8862B`/`#D9AE57` | Center | — |
| Ended calm box | `x:16, y:140, w:358, h:168` | Fouda + Thmanyah | `28px` / `16px` | `36px` / `1.7` | `--surface` `#FFFFFF` / `#16263A` | Right | 32 |
