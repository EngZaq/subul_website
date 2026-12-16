import type { WeekDay } from '@/components/motion'
import { addDays } from '@/lib/time'

const LABELS = ['اثنين', 'ثلاثا', 'أربعا', 'خميس', 'جمعة', 'سبت', 'أحد']

/** The week Monday→Sunday (the weekly review's week) as WeekPath draws it. A kept hard day is «hard». */
export function weekDays(today: string, kept: ReadonlySet<string>, hard: ReadonlySet<string>) {
  const index = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7
  const days: WeekDay[] = LABELS.map((_, i) => {
    if (i > index) return 'future'
    const day = addDays(today, i - index)
    return kept.has(day) ? (hard.has(day) ? 'hard' : 'kept') : 'empty'
  })
  return { days, today: index, labels: LABELS }
}
