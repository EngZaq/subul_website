import { get, set } from 'idb-keyval'
import { useCallback, useEffect, useRef, useState } from 'react'
import { applyOp, emptyDay, enqueue, flush, mergeServer, type DayEntry, type Op, type SendResult } from '@/lib/day-log'
import type { Prayer, PrayerStatus } from '@/lib/data'
import { supabase } from '@/lib/supabase'

/** Device storage is per account, so a shared phone never mixes two people's days. */
const k = (userId: string, name: string) => `u:${userId}:${name}`

export type SyncState = 'saved' | 'pending' | 'offline'

async function send(userId: string, op: Op): Promise<SendResult> {
  try {
    const { error, status } =
      op.kind === 'prayer'
        ? op.value === null
          ? await supabase.from('prayer_logs').delete().match({ user_id: userId, day: op.day, prayer: op.key })
          : await supabase.from('prayer_logs').upsert({ user_id: userId, day: op.day, prayer: op.key, status: op.value })
        : op.kind === 'habit'
          ? op.value === null
            ? await supabase.from('habit_logs').delete().match({ user_id: userId, day: op.day, habit_id: op.key })
            : await supabase.from('habit_logs').upsert({ user_id: userId, day: op.day, habit_id: op.key, level_done: op.value })
          : await supabase.from('day_logs').upsert({ user_id: userId, day: op.day, hard_day: op.value })
    if (!error) return 'ok'
    // No response, a server error, or an expired session we cannot refresh offline: try again later.
    if (status === 0 || status >= 500 || status === 401) return 'offline'
    return 'rejected' // e.g. the today/yesterday window has passed: keep it on the device, stop retrying
  } catch {
    return 'offline'
  }
}

async function fetchDays(days: string[]): Promise<Record<string, DayEntry>> {
  const [p, h, d] = await Promise.all([
    supabase.from('prayer_logs').select('day, prayer, status').in('day', days),
    supabase.from('habit_logs').select('day, habit_id, level_done').in('day', days),
    supabase.from('day_logs').select('day, hard_day').in('day', days),
  ])
  if (p.error || h.error || d.error) throw new Error('fetch failed')
  const out: Record<string, DayEntry> = Object.fromEntries(days.map((day) => [day, emptyDay()]))
  for (const r of p.data) out[r.day]!.prayers[r.prayer as Prayer] = r.status as PrayerStatus
  for (const r of h.data) out[r.day]!.habits[r.habit_id] = r.level_done
  for (const r of d.data) out[r.day]!.hardDay = r.hard_day
  return out
}

export function useDayLog(userId: string, days: string[]) {
  const daysKey = days.join(',')
  const [entries, setEntries] = useState<Record<string, DayEntry> | null>(null)
  const [sync, setSync] = useState<SyncState>('saved')
  const [rejected, setRejected] = useState(0)
  const outbox = useRef<Op[]>([])
  const entriesRef = useRef<Record<string, DayEntry>>({})
  const flushing = useRef<Promise<void> | null>(null)

  const persist = useCallback(
    (next: Record<string, DayEntry>) => {
      entriesRef.current = next
      setEntries(next)
      return Promise.all(Object.entries(next).map(([day, e]) => set(k(userId, `day:${day}`), e)))
    },
    [userId],
  )

  const runFlush = useCallback(() => {
    if (flushing.current) return flushing.current
    const run = (async () => {
      while (outbox.current.length) {
        const sending = outbox.current
        const { remaining, rejected: dropped } = await flush(sending, { send: (op) => send(userId, op) })
        // Keep anything enqueued while we were sending.
        const sent = new Set(sending.slice(0, sending.length - remaining.length))
        outbox.current = outbox.current.filter((o) => !sent.has(o))
        await set(k(userId, 'outbox'), outbox.current)
        if (dropped.length) setRejected((n) => n + dropped.length)
        if (remaining.length) {
          setSync('offline')
          return
        }
      }
      setSync('saved')
    })()
    // Clear the guard only after it is set (a flush with nothing to send finishes synchronously).
    flushing.current = run.finally(() => {
      flushing.current = null
    })
    return flushing.current
  }, [userId])

  // Load: device first (instant, works offline), then the server underneath any pending ops.
  useEffect(() => {
    let alive = true
    const list = daysKey.split(',')
    ;(async () => {
      const box = ((await get<Op[]>(k(userId, 'outbox'))) ?? []) as Op[]
      outbox.current = box
      const local: Record<string, DayEntry> = {}
      for (const day of list) local[day] = (await get<DayEntry>(k(userId, `day:${day}`))) ?? emptyDay()
      if (!alive) return
      entriesRef.current = local
      setEntries(local)
      setSync(box.length ? 'pending' : 'saved')
      try {
        const server = await fetchDays(list)
        if (!alive) return
        const merged = Object.fromEntries(list.map((day) => [day, mergeServer(server[day]!, outbox.current, day)]))
        await persist(merged)
      } catch {
        if (alive && outbox.current.length) setSync('offline')
      }
      if (alive) void runFlush()
    })()
    return () => {
      alive = false
    }
  }, [userId, daysKey, persist, runFlush])

  useEffect(() => {
    const onOnline = () => void runFlush()
    const onVisible = () => document.visibilityState === 'visible' && void runFlush()
    window.addEventListener('online', onOnline)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.removeEventListener('online', onOnline)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [runFlush])

  const write = useCallback(
    async (ops: Op[]) => {
      let next = entriesRef.current
      for (const op of ops) {
        next = { ...next, [op.day]: applyOp(next[op.day] ?? emptyDay(), op) }
        outbox.current = enqueue(outbox.current, op)
      }
      setSync('pending')
      await Promise.all([persist(next), set(k(userId, 'outbox'), outbox.current)])
      void runFlush()
    },
    [persist, runFlush, userId],
  )

  return { entries, sync, rejected, write }
}
