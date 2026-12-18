import { describe, expect, it } from 'vitest'
import { ramadanCountdown } from './ramadan-countdown'

describe('ramadanCountdown', () => {
  it('uses the requested Arabic grammar and singular forms', () => {
    const text = (days: number) => {
      const countdown = ramadanCountdown(days)
      return 'message' in countdown
        ? countdown.message
        : `${countdown.before} ${countdown.count} ${countdown.after}`
    }

    expect([0, 1, 2, 3, 10, 11, 52].map(text)).toEqual([
      'رمضان مبارك 🌙',
      'باقي يوم واحد على رمضان',
      'باقي يومين على رمضان',
      'باقي 3 أيام على رمضان',
      'باقي 10 أيام على رمضان',
      'باقي 11 يوم على رمضان',
      'باقي 52 يوم على رمضان',
    ])
  })
})
