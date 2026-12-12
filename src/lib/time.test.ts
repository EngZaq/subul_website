import { describe, expect, it } from 'vitest'
import { addDays, localDay, localHour } from './time'

describe('local time', () => {
  const at = new Date('2026-12-12T22:30:00Z') // 01:30 on the 13th in Amman (UTC+3)
  it('uses the person\'s timezone for the calendar day', () => {
    expect(localDay('Asia/Amman', at)).toBe('2026-12-13')
    expect(localDay('Europe/London', at)).toBe('2026-12-12')
  })
  it('reads the local hour', () => {
    expect(localHour('Asia/Amman', at)).toBe(1)
  })
  it('adds days across month ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28')
  })
})
