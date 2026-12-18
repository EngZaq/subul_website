/**
 * The journey's rules, in one place, with no UI and no database.
 * Every rule here has a test in journey.test.ts. Change a rule here and in the test together.
 * Dates are calendar days (YYYY-MM-DD) in the participant's own timezone.
 */

export type Month = 'before' | 'rajab' | 'shaban' | 'ramadan' | 'shawwal' | 'after'
export type Decision = 'up' | 'stay' | 'down'
export type Nudge = 'none' | 'gentle_push' | 'mentor_message'

/** Expected date, confirm after moon sighting. */
export const RAMADAN_START_DATE = '2027-02-08'

/** Approximate astronomical dates. Update when Jordan's Iftaa announces each month. */
export const SEASON = {
  rajab: '2026-12-10',
  shaban: '2027-01-09',
  ramadan: RAMADAN_START_DATE,
  shawwal: '2027-03-10',
  end: '2027-03-24', // two weeks of Shawwal follow-up
} as const

export const MAX_LEVEL = 3
/** How many habits a person may have active at once, by month. */
export const ACTIVE_CAP: Record<Month, number> = {
  before: 3, rajab: 3, shaban: 5, ramadan: 8, shawwal: 8, after: 8,
}
export const UP_THRESHOLD = 5 // days at the current level, out of 7, to be offered the next level
export const DOWN_THRESHOLD = 2 // days kept at the minimum or fewer, out of 7, to be offered an easier level
export const MILESTONE_STREAKS = [7, 21, 40] as const
export const KHATMA_PAGES = 604

const DAY_MS = 86_400_000
const toUtc = (d: string) => Date.parse(`${d}T00:00:00Z`)
export const daysBetween = (from: string, to: string) => Math.round((toUtc(to) - toUtc(from)) / DAY_MS)

export function monthOf(day: string): Month {
  if (day < SEASON.rajab) return 'before'
  if (day < SEASON.shaban) return 'rajab'
  if (day < SEASON.ramadan) return 'shaban'
  if (day < SEASON.shawwal) return 'ramadan'
  if (day < SEASON.end) return 'shawwal'
  return 'after'
}

/** Day number of the journey, counted from the person's own start date. Day 1 is the start day. */
export const journeyDay = (startedOn: string, today: string) => Math.max(1, daysBetween(startedOn, today) + 1)

/** Days left until the first of Ramadan, never negative. */
export const daysToRamadan = (today: string) => Math.max(0, daysBetween(today, SEASON.ramadan))

/**
 * Weekly suggestion for one habit. The app only suggests: the person decides.
 * daysAtLevel: days the habit was done at its current level or above.
 * daysKept:    days the habit was done at least at the minimum (hard days count here).
 */
export function weeklySuggestion(level: number, daysAtLevel: number, daysKept: number): Decision {
  if (level < MAX_LEVEL && daysAtLevel >= UP_THRESHOLD) return 'up'
  if (level > 0 && daysKept <= DOWN_THRESHOLD) return 'down'
  return 'stay'
}

/** A day is kept when every active habit reached at least its minimum. Prayers are tracked, not gated. */
export function isDayKept(activeHabitIds: string[], levelsDone: Record<string, number | undefined>): boolean {
  if (activeHabitIds.length === 0) return false
  return activeHabitIds.every((id) => (levelsDone[id] ?? -1) >= 0)
}

/**
 * A new habit can be opened when the active ones were each kept 5+ days in both of the last two weeks,
 * and the month's cap allows one more.
 */
export function canOpenNewHabit(month: Month, lastTwoWeeksKept: number[][]): boolean {
  const active = lastTwoWeeksKept.length
  if (active >= ACTIVE_CAP[month]) return false
  return lastTwoWeeksKept.every((weeks) => weeks.length >= 2 && weeks.slice(-2).every((kept) => kept >= UP_THRESHOLD))
}

/** Who reaches out when someone goes quiet. Never a guilt message; see docs/PRODUCT.md. */
export function nudgeFor(daysSinceLastLog: number): Nudge {
  if (daysSinceLastLog >= 4) return 'mentor_message'
  if (daysSinceLastLog >= 2) return 'gentle_push'
  return 'none'
}

/** Yesterday may still be logged until local noon. */
export function canStillLog(day: string, today: string, localHour: number): boolean {
  const back = daysBetween(day, today)
  if (back === 0) return true
  return back === 1 && localHour < 12
}

/** A returning person earns "العائد" when they log again after 4 or more silent days. */
export const isReturn = (daysSinceLastLog: number) => daysSinceLastLog >= 4

/**
 * «إذا تعثّرت»: the return message shows first when someone opens the app after two or more whole days
 * without logging anything. Someone who never logged counts from the day before they started.
 */
export function comesBackAfterAbsence(lastLogDay: string | null, startedOn: string, today: string): boolean {
  const silentDays = lastLogDay ? daysBetween(lastLogDay, today) - 1 : daysBetween(startedOn, today)
  return silentDays >= 2
}

/**
 * Current run of kept days, ending today or yesterday. Missing days do NOT reset what was built:
 * totalKept is what the garden shows; the run is only used to time celebrations.
 */
export function keptStats(keptDays: string[], today: string) {
  const set = new Set(keptDays)
  let run = 0
  let cursor = set.has(today) ? today : new Date(toUtc(today) - DAY_MS).toISOString().slice(0, 10)
  while (set.has(cursor)) {
    run += 1
    cursor = new Date(toUtc(cursor) - DAY_MS).toISOString().slice(0, 10)
  }
  return { totalKept: set.size, run }
}

/** Celebrate a milestone once, on the day the run first reaches it. */
export const milestoneReached = (run: number) => (MILESTONE_STREAKS as readonly number[]).includes(run)

/** Garden stage for a habit: grows with each level, then fruits in Ramadan. */
export type Stage = 'seed' | 'sprout' | 'sapling' | 'tree' | 'fruiting'
export function gardenStage(level: number, month: Month): Stage {
  if (month === 'ramadan' || month === 'shawwal') return level >= 1 ? 'fruiting' : 'tree'
  return (['seed', 'sprout', 'sapling', 'tree'] as const)[Math.min(Math.max(level, 0), 3)]! // index is clamped to 0..3
}

export function khatmaPagesPerDay(currentPage: number, remainingDays: number): number {
  const remaining = Math.max(0, KHATMA_PAGES - Math.min(Math.max(currentPage, 0), KHATMA_PAGES))
  if (remainingDays <= 0) return remaining
  return Math.ceil(remaining / remainingDays)
}

export function khatmaTargetDays(currentPage: number, pagesPerDay: number): number {
  const remaining = Math.max(0, KHATMA_PAGES - Math.min(Math.max(currentPage, 0), KHATMA_PAGES))
  if (pagesPerDay <= 0) return remaining > 0 ? 604 : 0
  return Math.ceil(remaining / pagesPerDay)
}

export function isFirstRamadanNight(today: string): boolean {
  return today === SEASON.ramadan
}

/**
 * Onboarding: where a person is today, per habit, becomes the starting suggestion.
 * current: -1 = not started yet, 0..3 = the level they already keep.
 * Suggests up to `cap` habits that still have room to grow, the least practised first
 * (catalog order breaks ties), each starting at the level they already keep (the minimum if none).
 * Only a suggestion: the person changes it freely.
 */
export interface StartingPoint { habitId: string; current: number; sort: number }
export interface Suggestion { habitId: string; level: number }
export function suggestHabits(points: StartingPoint[], cap: number): Suggestion[] {
  return points
    .filter((p) => p.current < MAX_LEVEL)
    .sort((a, b) => a.current - b.current || a.sort - b.sort)
    .slice(0, Math.max(0, cap))
    .map((p) => ({ habitId: p.habitId, level: Math.max(0, p.current) }))
}
