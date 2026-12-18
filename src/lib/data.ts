import { addDays, localDay } from '@/lib/time'
import type { Database, Json } from './database.types'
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

export interface AdminMember {
  id: string
  displayName: string
  gender: Gender
  role: Database['public']['Enums']['app_role']
  groupId: string | null
}

export interface AdminGroup {
  id: string
  name: string
  gender: Gender
  mentorId: string | null
}

export interface WeeklyReviewRow {
  habitId: string
  weekStart: string
  daysAtLevel: number
  daysKept: number
  decision: Database['public']['Enums']['review_decision']
}

export interface HabitWeek {
  habitId: string
  daysAtLevel: number
  daysKept: number
}

export interface ProgressSnapshot {
  keptDays: string[]
  activeDays: number
}

export type Ward = Tables['wards']['Row']

export interface WardUniversityCount {
  university: string
  count: number
}

export interface WardStats {
  total: number
  universities: WardUniversityCount[]
}

export interface TreeSnapshot {
  stage: number
  nameAr: string
  progress: number
  near: boolean
  myDropsToday: number
}

export interface MyWardContext {
  completed: boolean
  hasPreviousCompletion: boolean
  university: string | null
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

export async function getAdminWorkspace(): Promise<{ members: AdminMember[]; groups: AdminGroup[] }> {
  const [members, groups] = await Promise.all([
    supabase.from('profiles').select('id, display_name, gender, role, group_id').order('display_name'),
    supabase.from('groups').select('id, name, gender, mentor_id').order('name'),
  ])
  check(members)
  check(groups)
  return {
    members: (members.data ?? []).map((p) => ({
      id: p.id,
      displayName: p.display_name,
      gender: p.gender,
      role: p.role,
      groupId: p.group_id,
    })),
    groups: (groups.data ?? []).map((g) => ({
      id: g.id,
      name: g.name,
      gender: g.gender,
      mentorId: g.mentor_id,
    })),
  }
}

export async function createAdminGroup(name: string, gender: Gender): Promise<AdminGroup> {
  const row = check<{ id: string; name: string; gender: Gender; mentor_id: string | null }>(
    await supabase.from('groups').insert({ name, gender }).select('id, name, gender, mentor_id').single(),
  )
  return { id: row.id, name: row.name, gender: row.gender, mentorId: row.mentor_id }
}

export async function setAdminMember(userId: string, groupId: string, role: Database['public']['Enums']['app_role']): Promise<void> {
  check(await supabase.rpc('admin_set_member', { p_user: userId, p_group: groupId, p_role: role }))
}

export async function getPublishedWard(slug: string): Promise<Ward | null> {
  return check<Ward | null>(
    await supabase.from('wards').select('*').eq('slug', slug).eq('published', true).maybeSingle(),
  )
}

function publishedWardsQuery() {
  return supabase.from('wards').select('*').eq('published', true)
}

export async function getLatestPublishedWard(): Promise<Ward | null> {
  return check<Ward | null>(
    await publishedWardsQuery()
      .lte('ward_date', localDay('Asia/Amman'))
      .order('ward_date', { ascending: false })
      .limit(1)
      .maybeSingle(),
  )
}

export async function getCurrentWard(): Promise<Ward | null> {
  return check<Ward | null>(
    await publishedWardsQuery()
      .eq('ward_date', localDay('Asia/Amman'))
      .maybeSingle(),
  )
}

export async function getMyWardContext(wardId: string, userId: string): Promise<MyWardContext> {
  const [current, first] = await Promise.all([
    supabase
      .from('ward_completions')
      .select('ward_id')
      .eq('ward_id', wardId)
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('ward_completions')
      .select('university')
      .eq('user_id', userId)
      .order('completed_at', { ascending: true })
      .limit(1)
      .maybeSingle(),
  ])
  const currentRow = check<{ ward_id: string } | null>(current)
  const firstRow = check<{ university: string | null } | null>(first)
  return {
    completed: currentRow !== null,
    hasPreviousCompletion: firstRow !== null,
    university: firstRow?.university ?? null,
  }
}

export async function completeWard(wardId: string, userId: string, university: string | null): Promise<void> {
  check(await supabase.from('ward_completions').insert({ ward_id: wardId, user_id: userId, university }))
}

function parseWardUniversities(value: Json): WardUniversityCount[] {
  if (!Array.isArray(value)) throw new Error('Invalid ward stats university list')
  return value.map((entry) => {
    if (
      typeof entry !== 'object'
      || entry === null
      || Array.isArray(entry)
      || typeof entry.university !== 'string'
      || typeof entry.count !== 'number'
    ) {
      throw new Error('Invalid ward stats university row')
    }
    return { university: entry.university, count: entry.count }
  })
}

export async function getWardStats(slug: string): Promise<WardStats | null> {
  const rows = check(await supabase.rpc('ward_stats', { p_slug: slug }))
  const row = rows[0]
  return row ? { total: row.total, universities: parseWardUniversities(row.universities) } : null
}

export async function getSubulTree(): Promise<TreeSnapshot> {
  const rows = check(await supabase.rpc('subul_tree'))
  const row = rows[0]
  if (!row) throw new Error('Subul tree is not available')
  return {
    stage: row.stage,
    nameAr: row.name_ar,
    progress: row.progress,
    near: row.near,
    myDropsToday: row.my_drops_today,
  }
}

export async function myTreeContributionLast7Days(): Promise<boolean> {
  return check(await supabase.rpc('my_tree_contributed_last_7_days'))
}

export async function getAdminWards(): Promise<Ward[]> {
  return check(await supabase.from('wards').select('*').order('ward_date', { ascending: false }))
}

export async function createWard(ward: Pick<Ward, 'slug' | 'title' | 'description' | 'ward_date' | 'video_url'>): Promise<Ward> {
  return check(
    await supabase.from('wards').insert({ ...ward, published: false }).select('*').single(),
  )
}

export async function setWardPublished(slug: string, published: boolean): Promise<Ward> {
  return check(
    await supabase.from('wards').update({ published }).eq('slug', slug).select('*').single(),
  )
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

export async function getHabitWeek(
  habitIds: string[],
  weekStart: string,
  today: string,
  currentLevels: Record<string, number>,
): Promise<HabitWeek[]> {
  if (habitIds.length === 0) return []
  const rows = check<{ habit_id: string; level_done: number }[]>(
    await supabase
      .from('habit_logs')
      .select('habit_id, level_done')
      .in('habit_id', habitIds)
      .gte('day', weekStart)
      .lte('day', today),
  )
  return habitIds.map((habitId) => {
    const mine = rows.filter((row) => row.habit_id === habitId)
    return {
      habitId,
      daysAtLevel: mine.filter((row) => row.level_done >= currentLevels[habitId]!).length,
      daysKept: mine.filter((row) => row.level_done >= 0).length,
    }
  })
}

export async function getWeeklyReviews(weekStart: string): Promise<WeeklyReviewRow[]> {
  const rows = check<{ habit_id: string; week_start: string; days_at_level: number; days_kept: number; decision: Database['public']['Enums']['review_decision'] }[]>(
    await supabase
      .from('weekly_reviews')
      .select('habit_id, week_start, days_at_level, days_kept, decision')
      .eq('week_start', weekStart),
  )
  return rows.map((row) => ({
    habitId: row.habit_id,
    weekStart: row.week_start,
    daysAtLevel: row.days_at_level,
    daysKept: row.days_kept,
    decision: row.decision,
  }))
}

export async function saveWeeklyReview(
  userId: string,
  habitId: string,
  weekStart: string,
  stats: { daysAtLevel: number; daysKept: number },
  decision: Database['public']['Enums']['review_decision'],
): Promise<void> {
  check(await supabase.from('weekly_reviews').upsert({
    user_id: userId,
    habit_id: habitId,
    week_start: weekStart,
    days_at_level: stats.daysAtLevel,
    days_kept: stats.daysKept,
    decision,
  }))
}

export async function getProgressSnapshot(
  habitIds: string[],
  fromDay: string,
  toDay: string,
): Promise<ProgressSnapshot> {
  if (habitIds.length === 0) return { keptDays: [], activeDays: 0 }
  const rows = check<{ day: string; habit_id: string; level_done: number }[]>(
    await supabase
      .from('habit_logs')
      .select('day, habit_id, level_done')
      .in('habit_id', habitIds)
      .gte('day', fromDay)
      .lte('day', toDay),
  )
  const byDay = new Map<string, Record<string, number>>()
  for (const row of rows) {
    const day = byDay.get(row.day) ?? {}
    day[row.habit_id] = row.level_done
    byDay.set(row.day, day)
  }
  const keptDays = [...byDay.entries()]
    .filter(([, levels]) => habitIds.every((habitId) => (levels[habitId] ?? -1) >= 0))
    .map(([day]) => day)
  return { keptDays, activeDays: byDay.size }
}

export async function getReflectionAnswers(prefix: 'before' | 'after'): Promise<string | null> {
  const label = prefix === 'before' ? 'قبل الرحلة:' : 'بعد الرحلة:'
  const rows = check<{ body: string }[]>(
    await supabase
      .from('journal_entries')
      .select('body')
      .eq('kind', 'reflection')
      .order('created_at', { ascending: false })
      .limit(20),
  )
  return rows.map((row) => row.body).find((body) => body.startsWith(label))?.slice(label.length).trim() ?? null
}

export async function saveReflectionAnswer(
  userId: string,
  prefix: 'before' | 'after',
  body: string,
): Promise<void> {
  const label = prefix === 'before' ? 'قبل الرحلة:' : 'بعد الرحلة:'
  check(await supabase.from('journal_entries').insert({
    user_id: userId,
    kind: 'reflection',
    body: `${label}${body.trim()}`,
  }))
}

export interface PushSubscriptionPayload {
  endpoint: string
  p256dh: string
  auth: string
}

export async function savePushSubscription(
  userId: string,
  subscription: PushSubscriptionPayload,
): Promise<void> {
  const host = new URL(subscription.endpoint).hostname.toLowerCase()
  const allowed =
    host === 'fcm.googleapis.com' ||
    host.endsWith('.push.googleapis.com') ||
    host === 'updates.push.services.mozilla.com' ||
    host === 'web.push.apple.com' ||
    host.endsWith('.notify.windows.com') ||
    host.endsWith('.wns.windows.com')
  if (!allowed) throw new Error('unsupported push endpoint')
  check(await supabase.from('push_subscriptions').upsert(
    {
      user_id: userId,
      endpoint: subscription.endpoint,
      p256dh: subscription.p256dh,
      auth: subscription.auth,
      enabled: true,
    },
    { onConflict: 'endpoint' },
  ))
}

export async function disablePushSubscription(endpoint: string): Promise<void> {
  check(await supabase.from('push_subscriptions').update({ enabled: false }).eq('endpoint', endpoint))
}

export interface CollectiveGoalView {
  id: string
  title: string
  unit: string
  target: number
  dailyCap: number
  total: number
  contributedToday: number
}

export async function getCollectiveGoal(goalId: string, day: string): Promise<CollectiveGoalView | null> {
  const goal = check<{ id: string; title_ar: string; unit_ar: string; target: number; daily_cap: number } | null>(
    await supabase
      .from('collective_goals')
      .select('id, title_ar, unit_ar, target, daily_cap')
      .eq('id', goalId)
      .eq('active', true)
      .maybeSingle(),
  )
  if (!goal) return null
  const [{ data: totalData, error: totalError }, contribution] = await Promise.all([
    supabase.rpc('goal_total', { p_goal: goalId }),
    supabase.from('goal_contributions').select('amount').eq('goal_id', goalId).eq('day', day).maybeSingle(),
  ])
  if (totalError) throw new Error(totalError.message)
  check(contribution)
  return {
    id: goal.id,
    title: goal.title_ar,
    unit: goal.unit_ar,
    target: goal.target,
    dailyCap: goal.daily_cap,
    total: Number(totalData ?? 0),
    contributedToday: contribution.data?.amount ?? 0,
  }
}

export async function contributeToGoal(
  userId: string,
  goalId: string,
  day: string,
  amount: number,
): Promise<void> {
  check(await supabase.from('goal_contributions').upsert({
    user_id: userId,
    goal_id: goalId,
    day,
    amount,
  }))
}

export async function getFajrAheadShare(day: string): Promise<number | null> {
  const result = await supabase.rpc('fajr_ahead_share', { p_day: day })
  check(result)
  return result.data
}

export interface GroupRaceRow {
  groupId: string
  groupName: string
  keptShare: number
  isMine: boolean
}

export async function getGroupRace(weekStart: string): Promise<GroupRaceRow[]> {
  const result = await supabase.rpc('group_race', { p_week_start: weekStart })
  check(result)
  return (result.data ?? []).map((row) => ({
    groupId: row.group_id,
    groupName: row.group_name,
    keptShare: row.kept_share,
    isMine: row.is_mine,
  }))
}

export interface KhatmaPlan {
  currentPage: number
  pagesPerDay: number
  targetDate: string
}

export async function getKhatmaPlan(): Promise<KhatmaPlan | null> {
  const row = check<{ current_page: number; pages_per_day: number; target_date: string } | null>(
    await supabase
      .from('khatma_plans')
      .select('current_page, pages_per_day, target_date')
      .maybeSingle(),
  )
  return row ? {
    currentPage: row.current_page,
    pagesPerDay: row.pages_per_day,
    targetDate: row.target_date,
  } : null
}

export async function saveKhatmaPlan(
  userId: string,
  currentPage: number,
  pagesPerDay: number,
  targetDate: string,
): Promise<void> {
  check(await supabase.from('khatma_plans').upsert({
    user_id: userId,
    current_page: currentPage,
    pages_per_day: pagesPerDay,
    target_date: targetDate,
  }))
}

export async function getLastTenNights(): Promise<number[]> {
  const rows = check<{ night: number }[]>(
    await supabase.from('last_ten_nights').select('night').eq('checked', true),
  )
  return rows.map((row) => row.night)
}

export async function saveLastTenNight(userId: string, night: number, checked: boolean): Promise<void> {
  check(await supabase.from('last_ten_nights').upsert({
    user_id: userId,
    night,
    checked,
  }))
}

export async function getLetterToSelf(): Promise<string | null> {
  const row = check<{ body: string } | null>(
    await supabase
      .from('journal_entries')
      .select('body')
      .eq('kind', 'letter_to_self')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  )
  return row?.body ?? null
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
export async function getPublicText(
  key: 'welcome_principle' | 'subul_letter' | 'shaban_challenge' | 'dua_for_member',
): Promise<PublicText | null> {
  const row = check<{ body_m: string; body_f: string | null; source: string | null } | null>(
    await supabase.from('public_texts').select('body_m, body_f, source').eq('key', key).maybeSingle(),
  )
  return row ? { m: row.body_m, f: row.body_f, source: row.source } : null
}

/** Deletes the signed-in account and everything with it, then drops the local session. */
export async function deleteMyAccount(): Promise<void> {
  check(await supabase.rpc('delete_my_account'))
  // The user no longer exists on the server, so only the local session is left to remove.
  await supabase.auth.signOut({ scope: 'local' })
}

export interface Gendered {
  m: string
  f: string
}

export interface CurriculumWeek {
  weekNo: number
  ayahFrom: number
  ayahTo: number
  theme: string
  hadithRef: string
  hadithText: string
  /** Masculine and feminine forms; pick with g(gender, x.m, x.f). An object, so JSX cannot render it raw. */
  challengeRegular: Gendered
  challengeAdvanced: Gendered
  reviewQuestion: Gendered
}

/** The approved week that contains `day`, or null (before the start, after the end, or pending review). */
export async function getCurriculumWeek(day: string): Promise<CurriculumWeek | null> {
  const row = check<Database['public']['Tables']['curriculum_weeks']['Row'] | null>(
    await supabase
      .from('curriculum_weeks')
      .select('*')
      .eq('approved', true)
      .lte('starts_on', day)
      .gt('starts_on', addDays(day, -7))
      .maybeSingle(),
  )
  return row && {
    weekNo: row.week_no,
    ayahFrom: row.ayah_from,
    ayahTo: row.ayah_to,
    theme: row.theme,
    hadithRef: row.hadith_ref,
    hadithText: row.hadith_text,
    challengeRegular: { m: row.challenge_regular, f: row.challenge_regular_f },
    challengeAdvanced: { m: row.challenge_advanced, f: row.challenge_advanced_f },
    reviewQuestion: { m: row.review_question, f: row.review_question_f },
  }
}

export interface KahfVerse {
  number: number
  text: string
}

export async function getKahfVerses(from: number, to: number): Promise<KahfVerse[]> {
  const rows = check<{ verse_number: number; text_uthmani: string }[]>(
    await supabase
      .from('kahf_verses')
      .select('verse_number, text_uthmani')
      .eq('approved', true)
      .gte('verse_number', from)
      .lte('verse_number', to)
      .order('verse_number'),
  )
  return rows.map((row) => ({ number: row.verse_number, text: row.text_uthmani }))
}

export async function getWeekDone(weekNo: number): Promise<boolean> {
  return check<{ week_no: number } | null>(
    await supabase.from('curriculum_done').select('week_no').eq('week_no', weekNo).maybeSingle(),
  ) !== null
}

export async function saveWeekDone(userId: string, weekNo: number, done: boolean): Promise<void> {
  check(
    done
      ? await supabase.from('curriculum_done').upsert({ user_id: userId, week_no: weekNo })
      : await supabase.from('curriculum_done').delete().match({ user_id: userId, week_no: weekNo }),
  )
}

export const STUMBLE_TOPICS = ['fatigue', 'guilt', 'quran_break', 'fajr', 'return', 'after_ramadan'] as const
export type StumbleTopic = (typeof STUMBLE_TOPICS)[number]

export interface StumbleMessage {
  topic: StumbleTopic
  m: string
  f: string
}

/** The approved «إذا تعثّرت» messages, in the plan's order. Unapproved ones are hidden by RLS. */
export async function getStumbleMessages(): Promise<StumbleMessage[]> {
  const rows = check<{ topic: string; body_m: string; body_f: string }[]>(
    await supabase.from('stumble_messages').select('topic, body_m, body_f').eq('approved', true),
  )
  return STUMBLE_TOPICS.flatMap((topic) => {
    const row = rows.find((r) => r.topic === topic)
    return row ? [{ topic, m: row.body_m, f: row.body_f }] : []
  })
}

/** The last day before `today` on which I logged anything (a prayer, a habit or a hard day), or null. */
export async function getLastLogDayBefore(today: string): Promise<string | null> {
  const latest = (table: 'prayer_logs' | 'habit_logs' | 'day_logs') =>
    supabase.from(table).select('day').lt('day', today).order('day', { ascending: false }).limit(1)
  const results = await Promise.all([latest('prayer_logs'), latest('habit_logs'), latest('day_logs')])
  const days = results.flatMap((r) => check<{ day: string }[]>(r).map((row) => row.day))
  return days.sort().at(-1) ?? null
}
