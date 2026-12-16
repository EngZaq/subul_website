import { useEffect, useState } from 'react'
import { getProgressSnapshot } from '@/lib/data'
import type { DayEntry } from '@/lib/day-log'
import { isDayKept } from '@/lib/journey'
import { addDays } from '@/lib/time'
import { weekDays } from './week'

/** This week for WeekPath: earlier days from the server, the days open on Today from what was just logged. */
export function useWeek(userId: string, habitIds: string[], today: string, entries: Record<string, DayEntry> | null) {
  const [kept, setKept] = useState<string[] | null>(null)
  const ids = habitIds.join(',')

  useEffect(() => {
    let alive = true
    getProgressSnapshot(ids ? ids.split(',') : [], addDays(today, -6), today).then(
      (progress) => alive && setKept(progress.keptDays),
      () => {},
    )
    return () => {
      alive = false
    }
  }, [userId, ids, today])

  if (!kept) return null
  const all = new Set(kept)
  const hard: string[] = []
  for (const [day, entry] of Object.entries(entries ?? {})) {
    if (isDayKept(habitIds, entry.habits)) all.add(day)
    else all.delete(day)
    if (entry.hardDay) hard.push(day)
  }
  return weekDays(today, all, new Set(hard))
}
