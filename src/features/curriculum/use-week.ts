import { get, set } from 'idb-keyval'
import { useCallback, useEffect, useState } from 'react'
import {
  getCurriculumWeek,
  getKahfVerses,
  getWeekDone,
  saveWeekDone,
  type CurriculumWeek,
  type KahfVerse,
} from '@/lib/data'

interface Stored {
  week: CurriculumWeek | null
  verses: KahfVerse[]
  done: boolean
  /** The mark has not reached the server yet. */
  pending: boolean
}

/**
 * This week's station, offline-first: the device copy shows at once, a «عملته» tap is written there
 * first and sent on app open, `online` and `visibilitychange` (the writes are idempotent).
 */
export function useWeek(userId: string, today: string) {
  const [state, setState] = useState<Stored | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const key = `u:${userId}:week:${today}`

  const sync = useCallback(async () => {
    const stored = await get<Stored>(key)
    if (!stored?.pending || !stored.week) return
    try {
      await saveWeekDone(userId, stored.week.weekNo, stored.done)
    } catch {
      return
    }
    // A newer tap while sending stays pending.
    const latest = await get<Stored>(key)
    if (latest?.done !== stored.done) return
    await set(key, { ...latest, pending: false })
    setState({ ...latest, pending: false })
  }, [key, userId])

  useEffect(() => {
    let alive = true
    void (async () => {
      setFailed(false)
      const cached = await get<Stored>(key)
      if (alive && cached) setState(cached)
      await sync()
      try {
        const week = await getCurriculumWeek(today)
        const [verses, done] = week
          ? await Promise.all([getKahfVerses(week.ayahFrom, week.ayahTo), getWeekDone(week.weekNo)])
          : [[], false]
        const local = await get<Stored>(key)
        const next = { week, verses, done: local?.pending ? local.done : done, pending: local?.pending ?? false }
        await set(key, next)
        if (alive) setState(next)
      } catch {
        if (alive && !cached) setFailed(true)
      }
    })()
    return () => {
      alive = false
    }
  }, [key, today, sync, attempt])

  useEffect(() => {
    const onOnline = () => void sync()
    const onVisible = () => document.visibilityState === 'visible' && void sync()
    window.addEventListener('online', onOnline)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.removeEventListener('online', onOnline)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [sync])

  async function toggle() {
    if (!state) return
    const next = { ...state, done: !state.done, pending: true }
    setState(next)
    await set(key, next)
    await sync()
  }

  return { state, failed, retry: () => setAttempt((n) => n + 1), toggle }
}
