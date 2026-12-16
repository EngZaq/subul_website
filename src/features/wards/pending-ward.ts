import { wardPath } from '@/app/paths'

const PENDING_WARD_KEY = 'subul:pending-ward'
const INTENT_LIFETIME_MS = 10 * 60 * 1000
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function rememberPendingWard(slug: string): void {
  wardPath(slug)
  window.sessionStorage.setItem(PENDING_WARD_KEY, `${Date.now() + INTENT_LIFETIME_MS}:${slug}`)
}

export function pendingWardSlug(): string | null {
  const value = window.sessionStorage.getItem(PENDING_WARD_KEY)
  if (!value) return null
  const separator = value.indexOf(':')
  const expiresAt = Number(value.slice(0, separator))
  const slug = value.slice(separator + 1)
  if (separator <= 0 || !Number.isSafeInteger(expiresAt) || expiresAt <= Date.now() || !SLUG.test(slug)) {
    clearPendingWard()
    return null
  }
  return slug
}

export function clearPendingWard(): void {
  window.sessionStorage.removeItem(PENDING_WARD_KEY)
}
