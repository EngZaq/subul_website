// Renders the 1200×630 share image once, to public/og.png (committed). Never runs in the build.
// Re-run by hand when the plant or the tokens change:  node scripts/og-image.mjs
// Uses the Chromium Playwright already installs for tests, and Fouda Naskh from fonts-incoming/
// (read locally, never copied into the repo: the PNG holds pixels, not the font).
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const root = fileURLToPath(new URL('..', import.meta.url))
const out = `${root}public/og.png`

// Light tokens straight from src/styles/tokens.css (DESIGN.md is the source; this file mirrors it).
const css = readFileSync(`${root}src/styles/tokens.css`, 'utf8')
const lightBlock = css.slice(0, css.indexOf('@media'))
const token = (name) => {
  const m = lightBlock.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))
  if (!m) throw new Error(`token --${name} not found`)
  return m[1]
}
const [paper, ink, line, growth, gold] = ['paper', 'ink', 'line', 'growth', 'gold'].map(token)

const fouda = readFileSync(`${root}fonts-incoming/FoudaNaskh.ttf`).toString('base64')

// The same plant as src/features/welcome/plant.tsx, fully grown. Keep the two in step.
const plant = `
<svg viewBox="0 0 160 180" width="400" height="450" aria-hidden="true">
  <path d="M80 158 L80 58" stroke="${growth}" stroke-width="3.5" stroke-linecap="round" fill="none"/>
  <path d="M80 134 C62 132 52 118 55 104 C72 105 82 120 80 134Z" fill="${growth}"/>
  <path d="M80 112 C98 110 108 96 105 82 C88 84 79 98 80 112Z" fill="${growth}" opacity="0.85"/>
  <path d="M80 90 C66 88 59 77 61 66 C74 68 81 78 80 90Z" fill="${growth}" opacity="0.7"/>
  <circle cx="80" cy="52" r="9" fill="${gold}"/>
  <circle cx="103" cy="78" r="6" fill="${gold}"/>
  <circle cx="58" cy="100" r="6" fill="${gold}"/>
  <path d="M22 164 Q80 140 138 164 Q80 184 22 164Z" fill="${line}"/>
</svg>`

const html = `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
  @font-face { font-family: "Fouda Naskh"; src: url(data:font/ttf;base64,${fouda}) format("truetype"); }
  html, body { margin: 0; width: 1200px; height: 630px; background: ${paper}; }
  main { box-sizing: border-box; width: 1200px; height: 630px; padding: 0 140px;
         display: flex; align-items: center; justify-content: space-between; }
  .words { display: flex; flex-direction: column; gap: 4px; color: ${ink}; font-family: "Fouda Naskh"; }
  h1 { margin: 0; font-size: 190px; line-height: 1.2; font-weight: 400; }
  p { margin: 0; font-size: 72px; line-height: 1.3; }
</style></head>
<body><main>
  <div class="words"><h1>سُبُل</h1><p>رحلة رمضان</p></div>
  ${plant}
</main></body></html>`

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.setContent(html)
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: out, type: 'png' })
await browser.close()
console.log(`wrote ${out}`)
