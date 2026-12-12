import { describe, expect, it } from 'vitest'
import { AMMAN, formatTime, prayerTimes } from './prayer-times'

describe('prayer times (Amman, Awqaf 18°/18°, Shafi)', () => {
  const t = prayerTimes('2026-12-12', AMMAN)
  const hm = (d: Date) => d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Amman', hour: '2-digit', minute: '2-digit' })

  it('orders the five prayers through the day', () => {
    const order = [t.fajr, t.dhuhr, t.asr, t.maghrib, t.isha].map((d) => d.getTime())
    expect([...order].sort((a, b) => a - b)).toEqual(order)
  })

  it('matches the computed reference for 12 Dec 2026 (to be checked against the official Awqaf table before launch)', () => {
    expect([hm(t.fajr), hm(t.dhuhr), hm(t.asr), hm(t.maghrib), hm(t.isha)]).toEqual(['06:00', '12:30', '15:14', '17:33', '19:00'])
  })

  it('formats with Western digits', () => {
    expect(formatTime(t.fajr, 'Asia/Amman')).toBe('6:00')
    expect(formatTime(t.maghrib, 'Asia/Amman')).toBe('5:33')
  })
})
