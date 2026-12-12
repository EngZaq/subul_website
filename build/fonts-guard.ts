import { existsSync } from 'node:fs'
import type { Plugin } from 'vite'

/**
 * The font files are not in git (licenses: never committed, never offered for download), so CI builds
 * without them and falls back to the system font. A real deploy (SUBUL_DEPLOY set) must have them.
 */
export const FONT_FILES = [
  'fonts-incoming/thmanyah typeface/thmanyahsans/woff2/thmanyahsans-Regular.woff2',
  'fonts-incoming/FoudaNaskh.ttf',
  'fonts-incoming/Amiri-Regular.ttf',
] as const

export function fontsGuard(root: string): Plugin {
  return {
    name: 'subul:fonts-guard',
    apply: 'build',
    buildStart() {
      const missing = FONT_FILES.filter((f) => !existsSync(`${root}/${f}`))
      if (missing.length === 0) return
      const message = `Font files missing (served as delivered from fonts-incoming/): ${missing.join(', ')}`
      if (process.env.SUBUL_DEPLOY) throw new Error(message)
      this.warn(`${message}. Building with the fallback font.`)
    },
  }
}
