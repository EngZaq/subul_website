import type { Database } from './database.types'
import { supabase } from './supabase'

/**
 * Every read and write the participant screens make. RLS decides what is allowed (CLAUDE.md rule 3);
 * these helpers only shape the calls. Errors are thrown so screens can show a calm error state.
 */
type Tables = Database['public']['Tables']
export type Profile = Tables['profiles']['Row']
export type Gender = Database['public']['Enums']['gender']
export type Prayer = Database['public']['Enums']['prayer']
export type PrayerStatus = Database['public']['Enums']['prayer_status']

export interface CatalogHabit {
  id: string
  name: string
  sort: number
  isPrivate: boolean
  levels: string[] // index = level, 0 = the daily minimum
}

export interface MyHabit {
  habitId: string
  level: number
  startedOn: string
}

export interface MentorMember {
  userId: string
  displayName: string
  whatsapp: string | null
  lastLogDay: string | null
  daysSinceLog: number
  daysLoggedLast14: number
  activeHabits: { habit: string; level: number }[]
}

export const PRAYERS: Prayer[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']

function check<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message)
  return result.data as T // null only for maybeSingle(), whose callers type it as nullable
}

export async function getProfile(userId: string): Promise<Profile | null> {
  return check<Profile | null>(await supabase.from('profiles').select('*').eq('id', userId).maybeSingle())
}

export interface NewProfile {
  displayName: string
  gender: Gender
  whatsapp: string
}

export async function createProfile(userId: string, p: NewProfile): Promise<Profile> {
  return check(
    await supabase
      .from('profiles')
      .insert({
        id: userId,
        display_name: p.displayName,
        gender: p.gender,
        whatsapp: p.whatsapp,
        // The privacy page (linked under the phone field) says the team can see the number. No separate opt-in.
        whatsapp_visible_to_mentor: true,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Amman',
      })
      .select('*')
      .single(),
  )
}

export async function updateProfile(
  userId: string,
  patch: Pick<Tables['profiles']['Update'], 'reminder_after' | 'reward_text'>,
): Promise<void> {
  check(await supabase.from('profiles').update(patch).eq('id', userId))
}

/** Approved habits only (RLS hides the rest), with their level labels. */
export async function getCatalog(): Promise<CatalogHabit[]> {
  const habits = check(await supabase.from('habits').select('id, name_ar, sort, is_private').order('sort'))
  const levels = check(await supabase.from('habit_levels').select('habit_id, level, label_ar').order('level'))
  return habits.map((h) => ({
    id: h.id,
    name: h.name_ar,
    sort: h.sort,
    isPrivate: h.is_private,
    levels: levels.filter((l) => l.habit_id === h.id).map((l) => l.label_ar),
  }))
}

export async function getMyHabits(): Promise<MyHabit[]> {
  const rows = check(await supabase.from('user_habits').select('habit_id, level, started_on').eq('active', true))
  return rows.map((r) => ({ habitId: r.habit_id, level: r.level, startedOn: r.started_on }))
}

export async function getMentorGroup(): Promise<MentorMember[]> {
  const rows = check(await supabase.rpc('mentor_group_summary'))
  return rows.map((r) => ({
    userId: r.user_id,
    displayName: r.display_name,
    whatsapp: r.whatsapp,
    lastLogDay: r.last_log_day,
    daysSinceLog: r.days_since_log,
    daysLoggedLast14: r.days_logged_last_14,
    activeHabits: Array.isArray(r.active_habits)
      ? r.active_habits.flatMap((item) =>
          typeof item === 'object' && item !== null && 'habit' in item && 'level' in item
            ? [{ habit: String(item.habit), level: Number(item.level) }]
            : [],
        )
      : [],
  }))
}

/** Replace the active set with this selection (deactivating anything left out). */
export async function saveHabits(userId: string, selection: { habitId: string; level: number }[]): Promise<void> {
  const current = check(await supabase.from('user_habits').select('habit_id').eq('active', true))
  const keep = new Set(selection.map((s) => s.habitId))
  const drop = current.map((c) => c.habit_id).filter((id) => !keep.has(id))
  if (drop.length) check(await supabase.from('user_habits').update({ active: false }).in('habit_id', drop))
  check(
    await supabase
      .from('user_habits')
      .upsert(selection.map((s) => ({ user_id: userId, habit_id: s.habitId, level: s.level, active: true }))),
  )
}

export async function saveLetterToSelf(userId: string, body: string): Promise<void> {
  check(await supabase.from('journal_entries').insert({ user_id: userId, kind: 'letter_to_self', body }))
}

export interface DailyMessage {
  body: string
  source: string | null
}

/** Today's approved message (RLS returns approved rows only). Null when none is approved for that day. */
export async function getDailyMessage(dayIndex: number): Promise<DailyMessage | null> {
  if (dayIndex < 1 || dayIndex > 120) return null
  const row = check<{ body: string; source: string | null } | null>(
    await supabase.from('daily_messages').select('body, source').eq('day_index', dayIndex).maybeSingle(),
  )
  return row ? { body: row.body, source: row.source } : null
}

export interface PublicText {
  m: string
  f: string | null
  source: string | null
}

/**
 * An approved public text by key (welcome page, letter from Subul). Visitors can read these too.
 * Null when the reviewer has not approved it yet (RLS hides it): the screen then leaves that block out.
 */
export async function getPublicText(key: 'welcome_principle' | 'subul_letter'): Promise<PublicText | null> {
  const row = check<{ body_m: string; body_f: string | null; source: string | null } | null>(
    await supabase.from('public_texts').select('body_m, body_f, source').eq('key', key).maybeSingle(),
  )
  return row ? { m: row.body_m, f: row.body_f, source: row.source } : null
}
