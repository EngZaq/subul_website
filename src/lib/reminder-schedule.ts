import type { Prayer } from './data'

export type ReminderAnchor = Prayer

const ANCHOR_MINUTES: Record<ReminderAnchor, number> = {
  fajr: 5 * 60 + 45,
  dhuhr: 12 * 60 + 45,
  asr: 16 * 60,
  maghrib: 18 * 60 + 30,
  isha: 20 * 60 + 30,
}

export function reminderMinute(anchor: ReminderAnchor): number {
  return ANCHOR_MINUTES[anchor]
}

export function minuteInTimeZone(date: Date, timezone: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? 0)
  const minute = Number(parts.find((part) => part.type === 'minute')?.value ?? 0)
  return hour * 60 + minute
}

export function isReminderDue(date: Date, timezone: string, anchor: ReminderAnchor): boolean {
  const minute = minuteInTimeZone(date, timezone)
  const target = reminderMinute(anchor)
  return minute >= target && minute < target + 15
}

export function needsQuietNudge(daysSinceLastLog: number): boolean {
  return daysSinceLastLog >= 2
}
