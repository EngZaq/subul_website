/**
 * Offline-first logging (CLAUDE.md, "Offline logging"): every tap is written on the device first,
 * queued in an outbox, and flushed to Supabase on app open, `online` and `visibilitychange`.
 * Writes are idempotent upserts/deletes on composite keys, so retrying is always safe.
 * Safari has no Background Sync; nothing here depends on it.
 */
import type { PrayerStatus, Prayer } from './data'

export interface DayEntry {
  prayers: Partial<Record<Prayer, PrayerStatus>>
  habits: Record<string, number> // habitId -> level done (0 = the minimum)
  hardDay: boolean
}

export const emptyDay = (): DayEntry => ({ prayers: {}, habits: {}, hardDay: false })

export type Op =
  | { kind: 'prayer'; day: string; key: Prayer; value: PrayerStatus | null }
  | { kind: 'habit'; day: string; key: string; value: number | null }
  | { kind: 'hard_day'; day: string; key: 'hard_day'; value: boolean }

const opId = (op: Op) => `${op.kind}:${op.day}:${op.key}`

/** Add an op, replacing any older op for the same cell (last write wins). */
export function enqueue(outbox: Op[], op: Op): Op[] {
  return [...outbox.filter((o) => opId(o) !== opId(op)), op]
}

/** Apply one op to a day's local state. */
export function applyOp(entry: DayEntry, op: Op): DayEntry {
  const next: DayEntry = { prayers: { ...entry.prayers }, habits: { ...entry.habits }, hardDay: entry.hardDay }
  if (op.kind === 'prayer') {
    if (op.value === null) delete next.prayers[op.key]
    else next.prayers[op.key] = op.value
  } else if (op.kind === 'habit') {
    if (op.value === null) delete next.habits[op.key]
    else next.habits[op.key] = op.value
  } else next.hardDay = op.value
  return next
}

/** Server state, with anything still waiting in the outbox laid on top (the device is newer). */
export function mergeServer(server: DayEntry, pending: Op[], day: string): DayEntry {
  return pending.filter((o) => o.day === day).reduce(applyOp, server)
}

/** "Hard day": every active habit not yet logged is set to its minimum. */
export function hardDayOps(day: string, activeHabitIds: string[], entry: DayEntry): Op[] {
  return [
    { kind: 'hard_day', day, key: 'hard_day', value: true },
    ...activeHabitIds
      .filter((id) => entry.habits[id] === undefined)
      .map((id): Op => ({ kind: 'habit', day, key: id, value: 0 })),
  ]
}

export type SendResult = 'ok' | 'offline' | 'rejected'
export interface Remote {
  send: (op: Op) => Promise<SendResult>
}

/**
 * Send the outbox in order. Stops at the first network failure (keeps the rest for later).
 * A rejected op (e.g. the server's today/yesterday window has passed) is dropped from the outbox
 * but stays on the device, and is reported so the person can be told calmly.
 */
export async function flush(outbox: Op[], remote: Remote): Promise<{ remaining: Op[]; rejected: Op[] }> {
  const rejected: Op[] = []
  for (let i = 0; i < outbox.length; i++) {
    const op = outbox[i]!
    const result = await remote.send(op)
    if (result === 'offline') return { remaining: outbox.slice(i), rejected }
    if (result === 'rejected') rejected.push(op)
  }
  return { remaining: [], rejected }
}
