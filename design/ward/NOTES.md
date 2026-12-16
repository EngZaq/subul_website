# NOTES.md — Layout & Typography Specifications (`design/ward/`)

## 1. Story Card (`1080×1920`, safe zone `y=250` to `y=1580`)

| Element | x, y, w, h | Font | Size | Line-height | Token + Hex | Alignment | Max chars before wrap/shrink |
|---|---|---|---|---|---|---|---|
| Paper background | `x:0, y:0, w:1080, h:1920` | — | — | — | `--paper` `#F2F1EA` | Full bleed | — |
| Navy background | `x:0, y:0, w:1080, h:1920` | — | — | — | `--ink` `#133E6D` | Full bleed | — |
| Logo placeholder | `x:450, y:266, w:180, h:64` | Thmanyah | `22px` | `1.4` | `--surface` `#FFFFFF` / `--line` `#DFDDD0` / `--muted` `#52667C` | Center | 12 |
| Ward title | `x:64, y:430, w:952, h:96` | Fouda Naskh (Arabic only) | `72px` | `1.3` | `--ink` `#133E6D` (paper) / `--paper` `#F2F1EA` (navy) | Center | 22 |
| Big number | `x:64, y:550, w:952, h:190` | Thmanyah (`tabular-nums`) | `164px` | `1.15` | `--gold` `#B8862B` (paper) / `--gold` `#D9AE57` (navy) | Center | 9 |
| Result line | `x:64, y:760, w:952, h:64` | Thmanyah + `tabular-nums` | `40px` | `1.5` | `--text` `#1D2F45` (paper) / `--paper` `#F2F1EA` (navy) | Center | 34 |
| University line (`>=10`) | `x:64, y:840, w:952, h:52` | Thmanyah + `tabular-nums` | `32px` | `1.5` | `--growth` `#1F7A4D` (paper) / `--growth` `#4CB383` (navy) | Center | 32 |
| Path + plant motif | `x:320, y:960, w:440, h:220` | SVG vector | — | — | `--sky` `#89C6D1`, `--growth` `#1F7A4D`/`#4CB383`, `--gold` `#B8862B`/`#D9AE57` | Center | — |
| Date line | `x:64, y:1440, w:952, h:44` | Thmanyah | `28px` | `1.5` | `--muted` `#52667C` (paper) / `--sky` `#89C6D1` (navy) | Center | 28 |
| Domain tag | `x:64, y:1496, w:952, h:36` | Thmanyah | `24px` | `1.4` | `--muted` `#52667C` (paper) / `--line` `#DFDDD0` (navy) | Center | 20 |

## 2. Ward Page (`390×844`, 4px grid, `16px` side padding)

| Element | x, y, w, h (390×844) | Font | Size | Line-height | Token + Hex | Alignment | Max chars before wrap/shrink |
|---|---|---|---|---|---|---|---|
| Page canvas | `x:0, y:0, w:390, h:844` | — | — | — | `--paper` `#F2F1EA` / `#0F1B2A` | RTL | — |
| Ward title | `x:16, y:16, w:358, h:36` | Fouda Naskh (Arabic only) | `28px` | `1.3` | `--ink` `#133E6D` / `#E8EEF5` | Right | 24 |
| One-line summary | `x:16, y:68, w:358, h:28` | Thmanyah | `16px` | `1.7` | `--muted` `#52667C` / `#9AA8B8` | Right | 52 |
| 9:16 Video block | `x:105, y:112, w:180, h:320` | Thmanyah (`play` icon) | `14px` | `1.4` | `--surface` `#FFFFFF` / `#16263A` + `--sky` `#89C6D1` / `#5FA9B6` | Center | 24 |
| Ward text card | `x:16, y:448, w:358, h:72` | Amiri | `20px` | `1.85` | `--surface` `#FFFFFF` / `#16263A` + `--text` `#1D2F45` / `#E6E9EE` | Right | 42 |
| Primary CTA | `x:16, y:740, w:358, h:48` | Thmanyah | `16px` | `1.4` | `--ink` `#133E6D` / `--paper` `#F2F1EA` | Center | 24 |
| Quick-sign sheet | `x:0, y:424, w:390, h:420` | Thmanyah + Fouda title | `16px` / `24px` | `1.5` | `--surface` `#FFFFFF` / `#16263A` + `--sky-strong` `#327480` / `#5FA9B6` | Right / Center | 24 |
| Completed banner | `x:16, y:68, w:358, h:436` | Thmanyah + `tabular-nums` | `20px` / `16px` | `1.5` / `1.7` | `--gold-soft` `#F7EDD8` / `#3A2E17` + `--gold` `#B8862B` / `#D9AE57` | Center | 36 |
| Quiet journey link | `x:120, y:796, w:150, h:48` | Thmanyah | `14px` | `1.4` | `--sky-strong` `#327480` / `#5FA9B6` | Center | 22 |
