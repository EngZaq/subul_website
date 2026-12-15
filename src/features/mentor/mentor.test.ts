import { describe, expect, it } from 'vitest'
import { mentorStatus } from './Mentor'

describe('mentor status', () => {
  it('uses green below two quiet days', () => {
    expect(mentorStatus(0)).toBe('green')
    expect(mentorStatus(1)).toBe('green')
  })

  it('uses amber for 2–3 quiet days', () => {
    expect(mentorStatus(2)).toBe('amber')
    expect(mentorStatus(3)).toBe('amber')
  })

  it('uses red for 4 or more quiet days', () => {
    expect(mentorStatus(4)).toBe('red')
    expect(mentorStatus(30)).toBe('red')
  })
})
