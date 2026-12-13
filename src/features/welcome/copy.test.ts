import { describe, expect, it } from 'vitest'
import { ramadanCountdown } from './copy'

describe('ramadanCountdown', () => {
  it('uses «أيام» for 3 to 10 and «يوم» otherwise', () => {
    expect([1, 2, 3, 10, 11, 58].map((n) => ramadanCountdown(n)?.after)).toEqual([
      'يوم على رمضان', 'يوم على رمضان', 'أيام على رمضان', 'أيام على رمضان', 'يوم على رمضان', 'يوم على رمضان',
    ])
  })
  it('hides once Ramadan has come', () => {
    expect(ramadanCountdown(0)).toBeNull()
  })
})
