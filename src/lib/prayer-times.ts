import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan'
import type { Prayer } from './data'

/**
 * Prayer times, computed on the device (CLAUDE.md, "Prayer times").
 * Jordan: Awqaf parameters (18° / 18°, Shafi). Before launch, compare a full week with the official
 * Awqaf timetable for Amman and add per-prayer `adjustments` here if they differ.
 * Outside Jordan: the device location with Muslim World League.
 */
export interface Place {
  latitude: number
  longitude: number
  jordan: boolean
}

export const AMMAN: Place = { latitude: 31.9539, longitude: 35.9106, jordan: true }
const LOCATION_KEY = 'subul:place'

export function awqafParams() {
  const p = CalculationMethod.Other()
  p.fajrAngle = 18
  p.ishaAngle = 18
  p.madhab = Madhab.Shafi
  return p
}

/** day is the person's local calendar day (YYYY-MM-DD). */
export function prayerTimes(day: string, place: Place): Record<Prayer, Date> {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number]
  const params = place.jordan ? awqafParams() : CalculationMethod.MuslimWorldLeague()
  const t = new PrayerTimes(new Coordinates(place.latitude, place.longitude), new Date(y, m - 1, d), params)
  return { fajr: t.fajr, dhuhr: t.dhuhr, asr: t.asr, maghrib: t.maghrib, isha: t.isha }
}

/** Where to compute for: Jordan by timezone, otherwise a saved (rounded) device location, or unknown. */
export function placeFor(timeZone: string): Place | null {
  if (timeZone === 'Asia/Amman') return AMMAN
  const saved = localStorage.getItem(LOCATION_KEY)
  if (!saved) return null
  try {
    return JSON.parse(saved) as Place
  } catch {
    return null
  }
}

/** Asks for the location once. Rounded to ~1 km: enough for prayer times, kept on the device only. */
export function requestPlace(): Promise<Place> {
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const place = { latitude: Math.round(coords.latitude * 100) / 100, longitude: Math.round(coords.longitude * 100) / 100, jordan: false }
        localStorage.setItem(LOCATION_KEY, JSON.stringify(place))
        resolve(place)
      },
      reject,
      { maximumAge: 7 * 86_400_000, timeout: 15_000 },
    ),
  )
}

/** "5:22" style, Western digits (DESIGN.md), in the person's own timezone. */
export function formatTime(at: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('ar-JO-u-nu-latn', { timeZone, hour: 'numeric', minute: '2-digit', hour12: true })
    .format(at)
    .replace(/\s?[صم]$/, '')
}
