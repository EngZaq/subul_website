import { describe, expect, it } from 'vitest'
import {
  canOpenNewHabit, canStillLog, daysToRamadan, gardenStage, isDayKept, isReturn, journeyDay,
  keptStats, milestoneReached, monthOf, nudgeFor, weeklySuggestion,
} from './journey'

describe('months', () => {
  it('maps days to the right month', () => {
    expect(monthOf('2026-12-09')).toBe('before')
    expect(monthOf('2026-12-10')).toBe('rajab')
    expect(monthOf('2027-01-09')).toBe('shaban')
    expect(monthOf('2027-02-08')).toBe('ramadan')
    expect(monthOf('2027-03-10')).toBe('shawwal')
    expect(monthOf('2027-04-01')).toBe('after')
  })
  it('counts journey days from the start day as day 1', () => {
    expect(journeyDay('2026-12-10', '2026-12-10')).toBe(1)
    expect(journeyDay('2026-12-10', '2026-12-23')).toBe(14)
  })
  it('counts down to Ramadan and never goes negative', () => {
    expect(daysToRamadan('2026-12-24')).toBe(46)
    expect(daysToRamadan('2027-02-20')).toBe(0)
  })
})

describe('weekly suggestion', () => {
  it('offers the next level after 5 of 7 days at the current level', () => {
    expect(weeklySuggestion(1, 5, 7)).toBe('up')
    expect(weeklySuggestion(1, 4, 7)).toBe('stay')
  })
  it('never goes above the top level', () => {
    expect(weeklySuggestion(3, 7, 7)).toBe('stay')
  })
  it('offers an easier level when 2 or fewer days were kept', () => {
    expect(weeklySuggestion(2, 0, 2)).toBe('down')
    expect(weeklySuggestion(2, 0, 3)).toBe('stay')
  })
  it('never goes below the minimum', () => {
    expect(weeklySuggestion(0, 0, 0)).toBe('stay')
  })
})

describe('kept days', () => {
  it('needs every active habit at least at its minimum', () => {
    expect(isDayKept(['quran', 'adhkar'], { quran: 0, adhkar: 2 })).toBe(true)
    expect(isDayKept(['quran', 'adhkar'], { quran: 1 })).toBe(false)
    expect(isDayKept([], {})).toBe(false)
  })
  it('does not reset what was built when a day is missed', () => {
    const s = keptStats(['2026-12-10', '2026-12-11', '2026-12-13', '2026-12-14'], '2026-12-14')
    expect(s.totalKept).toBe(4)
    expect(s.run).toBe(2)
  })
  it('keeps the run alive until the end of today', () => {
    expect(keptStats(['2026-12-12', '2026-12-13'], '2026-12-14').run).toBe(2)
  })
  it('celebrates 7, 21 and 40 only', () => {
    expect([6, 7, 8, 21, 40].map(milestoneReached)).toEqual([false, true, false, true, true])
  })
})

describe('opening a new habit', () => {
  it('needs two strong weeks on every active habit', () => {
    expect(canOpenNewHabit('rajab', [[5, 6], [7, 5]])).toBe(true)
    expect(canOpenNewHabit('rajab', [[5, 4], [7, 5]])).toBe(false)
    expect(canOpenNewHabit('rajab', [[6]])).toBe(false)
  })
  it('respects the month cap', () => {
    expect(canOpenNewHabit('rajab', [[7, 7], [7, 7], [7, 7]])).toBe(false)
    expect(canOpenNewHabit('shaban', [[7, 7], [7, 7], [7, 7]])).toBe(true)
  })
})

describe('staying connected', () => {
  it('stays silent for one missed day, nudges after two, and hands over to the mentor after four', () => {
    expect([0, 1, 2, 3, 4, 9].map(nudgeFor)).toEqual(['none', 'none', 'gentle_push', 'gentle_push', 'mentor_message', 'mentor_message'])
  })
  it('lets yesterday be logged until noon only', () => {
    expect(canStillLog('2026-12-14', '2026-12-14', 23)).toBe(true)
    expect(canStillLog('2026-12-13', '2026-12-14', 11)).toBe(true)
    expect(canStillLog('2026-12-13', '2026-12-14', 12)).toBe(false)
    expect(canStillLog('2026-12-12', '2026-12-14', 8)).toBe(false)
  })
  it('marks a return after four quiet days', () => {
    expect(isReturn(3)).toBe(false)
    expect(isReturn(4)).toBe(true)
  })
})

describe('garden', () => {
  it('grows with each level and fruits in Ramadan', () => {
    expect(gardenStage(0, 'rajab')).toBe('seed')
    expect(gardenStage(3, 'shaban')).toBe('tree')
    expect(gardenStage(1, 'ramadan')).toBe('fruiting')
    expect(gardenStage(0, 'ramadan')).toBe('tree')
  })
})
