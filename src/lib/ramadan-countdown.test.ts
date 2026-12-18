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
      'باقي يوم واحد لرمضان',
      'باقي يومين لرمضان',
      'باقي 3 أيام لرمضان',
      'باقي 10 أيام لرمضان',
      'باقي 11 يوم لرمضان',
      'باقي 52 يوم لرمضان',
    ])
  })
})
