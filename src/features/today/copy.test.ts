import { describe, expect, it } from 'vitest'
import { greeting, habitsLeft, milestoneCopy, stageLabel } from './copy'

describe('Today copy', () => {
  it('agrees in number', () => {
    expect(habitsLeft(1)).toBe('باقيلك عادة وحدة ويكتمل يومك')
    expect(habitsLeft(2)).toBe('باقيلك عادتين ويكتمل يومك')
    expect(habitsLeft(3)).toBe('باقيلك 3 عادات ويكتمل يومك')
    expect(habitsLeft(11)).toBe('باقيلك 11 عادة ويكتمل يومك')
    expect(habitsLeft(0)).toBe('')
  })
  it('greets by time of day', () => {
    expect(greeting(2)).toBe('ليلة طيبة')
    expect(greeting(9)).toBe('صباح الخير')
    expect(greeting(18)).toBe('مساء الخير')
  })
  it('labels garden stages and milestones', () => {
    expect(stageLabel('seed')).toBe('بذرة')
    expect(stageLabel('fruiting')).toBe('نبتة مثمرة')
    expect(milestoneCopy(7)).toContain('سبعة أيام')
    expect(milestoneCopy(8)).toBeNull()
    expect(milestoneCopy(7, 'female')).toContain('تذكّري')
  })
})
