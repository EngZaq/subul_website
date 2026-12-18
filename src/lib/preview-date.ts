import { localDay } from './time'

const PREVIEW_DATE_KEY = 'subul:local-preview-date'

export function isValidPreviewDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

export function getLocalPreviewDate(): string | null {
  if ((import.meta.env.MODE !== 'development' && import.meta.env.MODE !== 'preview') || typeof window === 'undefined') return null
  const value = window.localStorage.getItem(PREVIEW_DATE_KEY)
  return value && isValidPreviewDate(value) ? value : null
}

export function setLocalPreviewDate(value: string): void {
  if (import.meta.env.MODE !== 'development' && import.meta.env.MODE !== 'preview') {
    throw new Error('Local preview dates are only available in development and preview builds')
  }
  if (!isValidPreviewDate(value)) throw new Error('Invalid local preview date')
  window.localStorage.setItem(PREVIEW_DATE_KEY, value)
}

export function clearLocalPreviewDate(): void {
  if (import.meta.env.MODE !== 'development' && import.meta.env.MODE !== 'preview') {
    throw new Error('Local preview dates are only available in development and preview builds')
  }
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(PREVIEW_DATE_KEY)
}

/** Preview seasonal screens without changing the date used for server writes or daily logs. */
export function previewDay(timeZone: string, at: Date = new Date()): string {
  return getLocalPreviewDate() ?? localDay(timeZone, at)
}
