import { describe, expect, it } from 'vitest'
import { applyOp, emptyDay, enqueue, flush, hardDayOps, mergeServer, type Op, type Remote, type SendResult } from './day-log'

const D = '2026-12-12'
const habit = (key: string, value: number | null, day = D): Op => ({ kind: 'habit', day, key, value })

describe('outbox', () => {
  it('keeps one op per cell, the latest', () => {
    let box: Op[] = []
    box = enqueue(box, habit('quran', 1))
    box = enqueue(box, { kind: 'prayer', day: D, key: 'fajr', value: 'on_time' })
    box = enqueue(box, habit('quran', null))
    expect(box).toEqual([{ kind: 'prayer', day: D, key: 'fajr', value: 'on_time' }, habit('quran', null)])
  })

  it('lays pending ops over server state for that day only', () => {
    const server = { ...emptyDay(), habits: { quran: 1, adhkar: 0 } }
    const merged = mergeServer(server, [habit('adhkar', null), habit('sunan', 2), habit('dua', 0, '2026-12-11')], D)
    expect(merged.habits).toEqual({ quran: 1, sunan: 2 })
  })

  it('applies prayer and hard-day ops without touching the input', () => {
    const start = emptyDay()
    const after = applyOp(applyOp(start, { kind: 'prayer', day: D, key: 'isha', value: 'late' }),
      { kind: 'hard_day', day: D, key: 'hard_day', value: true })
    expect(after).toEqual({ prayers: { isha: 'late' }, habits: {}, hardDay: true })
    expect(start).toEqual(emptyDay())
  })
})

describe('hard day', () => {
  it('sets only the habits not yet logged to the minimum', () => {
    const entry = { ...emptyDay(), habits: { quran: 2 } }
    expect(hardDayOps(D, ['quran', 'adhkar'], entry)).toEqual([
      { kind: 'hard_day', day: D, key: 'hard_day', value: true },
      habit('adhkar', 0),
    ])
  })
})

describe('flush', () => {
  const remote = (results: SendResult[]): Remote & { sent: Op[] } => {
    const sent: Op[] = []
    return { sent, send: async (op) => (sent.push(op), results.shift() ?? 'ok') }
  }

  it('sends everything when online', async () => {
    const r = remote([])
    expect(await flush([habit('a', 0), habit('b', 1)], r)).toEqual({ remaining: [], rejected: [] })
    expect(r.sent).toHaveLength(2)
  })

  it('stops at the first network failure and keeps the rest in order', async () => {
    const box = [habit('a', 0), habit('b', 1), habit('c', 2)]
    expect(await flush(box, remote(['ok', 'offline']))).toEqual({ remaining: [habit('b', 1), habit('c', 2)], rejected: [] })
  })

  it('drops a rejected op from the outbox and reports it', async () => {
    const old = habit('a', 0, '2026-12-01')
    expect(await flush([old, habit('b', 1)], remote(['rejected']))).toEqual({ remaining: [], rejected: [old] })
  })
})
