import { describe, expect, it } from 'vitest'
import { isReminderDue, needsQuietNudge, reminderMinute } from './reminder-schedule'

describe('reminder schedule', () => {
  it('anchors the reminder to the chosen prayer window', () => {
    expect(reminderMinute('fajr')).toBe(345)
    expect(isReminderDue(new Date('2026-12-16T02:50:00Z'), 'Asia/Amman', 'fajr')).toBe(true)
  })
  it('does not fire outside the 15-minute window', () => {
    expect(isReminderDue(new Date('2026-12-16T03:10:00Z'), 'Asia/Amman', 'fajr')).toBe(false)
  })
  it('nudges after two quiet days', () => {
    expect(needsQuietNudge(1)).toBe(false)
    expect(needsQuietNudge(2)).toBe(true)
  })
})
