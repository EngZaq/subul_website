import { useSyncExternalStore } from 'react'
import type { AppPath } from './paths'

export { PATHS, landingPath, mayStayOn, signedOutPath, wardPath, wardSlugFromPath, type AppPath } from './paths'

/**
 * A tiny router for fixed app paths plus public ward slugs (CLAUDE.md rule 11: no personal identifiers in URLs).
 * Which screen shows is decided by the session and profile; the public ward path identifies content only.
 */
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())
window.addEventListener('popstate', notify)

export function navigate(path: AppPath, { replace = false } = {}) {
  if (window.location.pathname === path) return
  // Marked, so a back button can tell an in-app arrival from a link opened from outside.
  if (replace) window.history.replaceState(window.history.state, '', path)
  else window.history.pushState({ inApp: true }, '', path)
  notify()
}

export function usePath() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => window.location.pathname,
  )
}

/** Props for an in-app link: a real href (open in new tab, crawlers) with client-side navigation on click. */
export function linkTo(path: AppPath) {
  return {
    href: path,
    onClick: (e: { preventDefault(): void; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean }) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      navigate(path)
      window.scrollTo(0, 0)
    },
  }
}

/** Back if we got here from inside the app; otherwise go to a fixed fallback (never leave the site). */
export function back(fallback: AppPath) {
  if ((window.history.state as { inApp?: boolean } | null)?.inApp) window.history.back()
  else navigate(fallback, { replace: true })
}
