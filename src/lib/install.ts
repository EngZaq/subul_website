/**
 * Add-to-Home-Screen helpers. iPhone gets web push only from an installed app (iOS 16.4+), and an
 * installed app keeps its own storage, separate from Safari.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: BeforeInstallPromptEvent | null = null
const listeners = new Set<() => void>()

/** Call once at startup so the browser's install offer is kept for our own button. */
export function captureInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as BeforeInstallPromptEvent
    listeners.forEach((l) => l())
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    listeners.forEach((l) => l())
  })
}

export const canPromptInstall = () => deferred !== null
export function onInstallAvailability(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false
  await deferred.prompt()
  const { outcome } = await deferred.userChoice
  deferred = null
  return outcome === 'accepted'
}

export function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export function isIos(): boolean {
  const ua = navigator.userAgent
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)
}

export type Platform =
  | 'standalone' // already installed: never offer
  | 'ios-safari' // the only iPhone browser that can add to the Home Screen with push
  | 'ios-inapp' // Instagram / Facebook inside the app
  | 'ios-browser' // Chrome, Firefox, Edge on iPhone
  | 'android-inapp'
  | 'android'
  | 'other'

/** Instagram and Facebook open links in their own web view; most people arrive from a story. */
export const isInAppBrowser = (ua: string) => /Instagram|FBAN|FBAV|FB_IAB|FBIOS/.test(ua)

export function detectPlatform(env: { ua: string; maxTouchPoints?: number; standalone?: boolean }): Platform {
  const { ua } = env
  if (env.standalone) return 'standalone'
  const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && (env.maxTouchPoints ?? 0) > 1)
  if (ios) {
    if (isInAppBrowser(ua)) return 'ios-inapp'
    if (/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua)) return 'ios-browser'
    // A web view that is not Safari has no "Safari/" token.
    return /Safari\//.test(ua) ? 'ios-safari' : 'ios-inapp'
  }
  if (/Android/.test(ua)) return isInAppBrowser(ua) ? 'android-inapp' : 'android'
  return 'other'
}

export const currentPlatform = (): Platform =>
  detectPlatform({ ua: navigator.userAgent, maxTouchPoints: navigator.maxTouchPoints, standalone: isStandalone() })

// ---- Asking: once at the end of onboarding, once more 3 days after the first «لاحقًا», never again. ----
const OFFER_KEY = 'subul:install-offer'
const THREE_DAYS = 3 * 24 * 60 * 60 * 1000
type Offer = { skips: number; last: number }

function readOffer(): Offer | null {
  try {
    const v = JSON.parse(localStorage.getItem(OFFER_KEY) ?? 'null') as Offer | null
    return v && typeof v.skips === 'number' && typeof v.last === 'number' ? v : null
  } catch {
    return null
  }
}

/** Pure: should the guide show now? `offer` is what was stored. */
export function installOfferDue(offer: Offer | null, now: number): boolean {
  if (!offer) return true
  return offer.skips === 1 && now - offer.last >= THREE_DAYS
}
export const shouldOfferInstall = (now = Date.now()) => installOfferDue(readOffer(), now)
/** The first ask (onboarding) is due when nothing is stored; the later one only after a skip. */
export const hasSkippedInstall = () => readOffer() !== null
export function recordInstallSkip(now = Date.now()) {
  localStorage.setItem(OFFER_KEY, JSON.stringify({ skips: (readOffer()?.skips ?? 0) + 1, last: now }))
}
