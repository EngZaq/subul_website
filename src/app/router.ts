import { useSyncExternalStore } from 'react'

/**
 * A tiny router with fixed paths only (CLAUDE.md rule 11: no identifiers or personal data in URLs).
 * Which screen shows is decided by the session and profile; the path just mirrors it.
 */
export const PATHS = { signIn: '/', welcome: '/welcome', today: '/today' } as const
export type AppPath = (typeof PATHS)[keyof typeof PATHS]

const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())
window.addEventListener('popstate', notify)

export function navigate(path: AppPath, { replace = false } = {}) {
  if (window.location.pathname === path) return
  if (replace) window.history.replaceState(null, '', path)
  else window.history.pushState(null, '', path)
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
