import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// Reads the real tokens.css so the test breaks if anyone edits a color without checking contrast.
const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8')

function block(source: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const m of source.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})/gi)) out[m[1]!] = m[2]!
  return out
}
const darkStart = css.indexOf('@media (prefers-color-scheme: dark)')
const light = block(css.slice(0, darkStart))
const dark = block(css.slice(darkStart))

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

// DESIGN.md: body text ≥ 4.5:1 on its background in both modes.
// --sky and --gold are decoration only (DESIGN.md) and are deliberately not in this list.
const TEXT_PAIRS: [string, string][] = [
  ['text', 'paper'], ['text', 'surface'], ['text', 'growth-soft'], ['text', 'gold-soft'],
  ['muted', 'paper'], ['muted', 'surface'],
  ['ink', 'paper'], ['ink', 'surface'],
  ['paper', 'ink'], // primary button label
  ['growth', 'surface'], ['growth', 'growth-soft'],
  ['danger', 'surface'],
  ['sky-strong', 'surface'], ['sky-strong', 'paper'], // links, focus rings
  ['gold-strong', 'gold-soft'], ['gold-strong', 'surface'], // gold text
]

describe.each([['light', light], ['dark', dark]] as const)('%s tokens', (_mode, tokens) => {
  it('defines all fourteen DESIGN.md colors', () => {
    expect(Object.keys(tokens).sort()).toEqual(
      [
        'danger', 'gold', 'gold-soft', 'gold-strong', 'growth', 'growth-soft', 'ink', 'line', 'muted', 'paper',
        'sky', 'sky-strong', 'surface', 'text',
      ],
    )
  })
  it.each(TEXT_PAIRS)('%s on %s is at least 4.5:1', (fg, bg) => {
    expect(contrast(tokens[fg]!, tokens[bg]!)).toBeGreaterThanOrEqual(4.5)
  })
})
