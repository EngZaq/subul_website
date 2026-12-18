import { DayKept, PrayerCheck, SeedLoader, Watering, WeekPath } from '@/components/motion'
import { ArrowRight, Check, ChevronLeft, Clock, CloudOff, Minus, Moon, Volume2, VolumeX } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Screen } from '@/components/screen'
import { PreviewDateControl } from '@/components/preview-date-control'
import { HabitEmptyState } from '@/components/habit-empty-state'
import { RamadanCountdown } from '@/components/ramadan-countdown'
import { SubulTree, useSubulTree } from '@/features/tree/SubulTree'
import { WardBanner } from '@/features/wards/WardBanner'
import { PRAYER_NAMES } from '@/features/onboarding/Onboarding'
import { hardDayOps, type DayEntry, type Op } from '@/lib/day-log'
import {
  PRAYERS, getDailyMessage, getLastLogDayBefore, type CatalogHabit, type DailyMessage, type MyHabit, type Prayer, type PrayerStatus, type Profile,
} from '@/lib/data'
import { WeekCard } from '@/features/curriculum/WeekCard'
import { openStumble, useStumbleMessages } from '@/features/stumble/use-stumble'
import { get, set } from 'idb-keyval'
import { canStillLog, comesBackAfterAbsence, daysToRamadan, isDayKept, journeyDay, monthOf } from '@/lib/journey'
import { formatTime, placeFor, prayerTimes, requestPlace, type Place } from '@/lib/prayer-times'
import { addDays, localDay, localHour } from '@/lib/time'
import { g } from '@/lib/gender'
import { cn } from '@/lib/utils'
import { greeting, habitsLeft } from './copy'
import { useDayLog, type SyncState } from './use-day-log'
import { useWeek } from './use-week'
import { Button } from '@/components/ui/button'
import { isIos, isStandalone } from '@/lib/install'
import { disablePush, enablePush, pushOptInAvailable } from '@/lib/push'
import { previewDay } from '@/lib/preview-date'
import { getSoundEnabled, play, setSoundEnabled } from '@/lib/sound'
const Review = lazy(() => import('@/features/review/Review').then((module) => ({ default: module.Review })))
const Garden = lazy(() => import('@/features/garden/Garden').then((module) => ({ default: module.Garden })))
const Shaban = lazy(() => import('@/features/shaban/Shaban').then((module) => ({ default: module.Shaban })))
const Ramadan = lazy(() => import('@/features/ramadan/Ramadan').then((module) => ({ default: module.Ramadan })))

const REMINDER_OFFER_KEY = 'subul:reminder-offer'
const EASE = [0.2, 0.8, 0.2, 1] as const
const tap = () => navigator.vibrate?.(10)

export function Today({
  userId, profile, habits, catalog, onChanged,
}: {
  userId: string
  profile: Profile
  habits: MyHabit[]
  catalog: CatalogHabit[]
  onChanged: () => void
}) {
  const tz = profile.timezone
  const today = localDay(tz)
  const seasonDate = previewDay(tz)
  const countdownDays = daysToRamadan(seasonDate)
  const yesterday = addDays(today, -1)
  const started = habits.map((h) => h.startedOn).sort()[0] ?? today
  const { entries, sync, rejected, write } = useDayLog(userId, [yesterday, today])
  const { dropFrom, refreshTree } = useSubulTree()
  const [viewing, setViewing] = useState<'today' | 'yesterday'>('today')
  const [celebrate, setCelebrate] = useState(false)
  const [soundEnabled, setSoundEnabledState] = useState(getSoundEnabled)
  const [reviewing, setReviewing] = useState(false)
  const [garden, setGarden] = useState(false)
  const [shaban, setShaban] = useState(false)
  const [ramadan, setRamadan] = useState(false)
  const [pushState, setPushState] = useState<'idle' | 'enabled' | 'denied' | 'unsupported'>('idle')
  // First open from the Home Screen on iPhone: offer the existing reminder opt-in once.
  const firstOpenOffer = pushState === 'idle' && isIos() && isStandalone() && pushOptInAvailable() && localStorage.getItem(REMINDER_OFFER_KEY) === null
  const stumble = useStumbleMessages()
  const hasStumble = (topic: 'fatigue' | 'return') => Boolean(stumble.messages?.some((m) => m.topic === topic))
  // Coming back after days away: the «إذا تعثّرت» return message shows before any numbers, once a day.
  const [absenceChecked, setAbsenceChecked] = useState(false)

  const day = viewing === 'today' ? today : yesterday
  const canLogYesterday = started <= yesterday && canStillLog(yesterday, today, localHour(tz))
  const entry = entries?.[day]
  const active = useMemo(
    () => habits.flatMap((h) => {
      const c = catalog.find((x) => x.id === h.habitId)
      return c ? [{ ...h, habit: c }] : []
    }),
    [habits, catalog],
  )
  const activeIds = active.map((a) => a.habitId)
  const kept = entry ? isDayKept(activeIds, entry.habits) : false
  const left = entry ? activeIds.filter((id) => entry.habits[id] === undefined).length : activeIds.length
  const journey = journeyDay(started, today)
  const week = useWeek(userId, activeIds, today, entries)

  useEffect(() => {
    if (sync === 'saved') void refreshTree()
  }, [sync, refreshTree])

  useEffect(() => {
    if (absenceChecked || !entries || !stumble.messages) return
    let alive = true
    const shownKey = `u:${userId}:stumble-return:${today}`
    const loggedHere = [yesterday, today].some((d) => {
      const e = entries[d]
      return e && (e.hardDay || Object.keys(e.prayers).length > 0 || Object.keys(e.habits).length > 0)
    })
    void (async () => {
      try {
        if (!loggedHere && hasStumble('return') && !(await get(shownKey))) {
          const last = await getLastLogDayBefore(today)
          if (alive && comesBackAfterAbsence(last, started, today)) {
            await set(shownKey, true)
            void play('return')
            openStumble('return')
            return
          }
        }
      } catch {
        // Offline or a failed read: carry on to today as usual.
      }
      if (alive) setAbsenceChecked(true)
    })()
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once the day's entries and messages are in
  }, [entries, stumble.messages, absenceChecked])

  function leaveFor(open: (value: true) => void) {
    setCelebrate(false)
    open(true)
  }

  function toggleSound() {
    const enabled = !soundEnabled
    setSoundEnabled(enabled)
    setSoundEnabledState(enabled)
  }

  async function log(ops: Op[], playCompletionSound = true, source: HTMLElement | null = null, dropSoundAlreadyPlayed = false) {
    tap()
    const wasKept = kept
    const wasSaved = Boolean(entry && (
      entry.hardDay || Object.keys(entry.prayers).length > 0 || Object.keys(entry.habits).length > 0
    ))
    const addsSavedDay = ops.some((op) => op.kind === 'hard_day' ? op.value : op.value !== null)
    await write(ops)
    if (day === today && !wasSaved && addsSavedDay) {
      dropFrom(source, dropSoundAlreadyPlayed || !playCompletionSound)
    }
    if (!wasKept && entry) {
      const after = ops.reduce((e, op) => (op.kind === 'habit' && op.value !== null ? { ...e, habits: { ...e.habits, [op.key]: op.value } } : e), entry)
      if (isDayKept(activeIds, after.habits)) {
        setCelebrate(true)
        if (playCompletionSound) {
          void play('leaf')
          window.setTimeout(() => void play('taqabbal'), 400)
        }
      }
    }
  }

  if (reviewing) {
    return (
      <Suspense fallback={<Screen><SeedLoader label="عم نحمّل المراجعة" className="self-center py-8" /></Screen>}>
        <Review
          userId={userId}
          timezone={tz}
          gender={profile.gender}
          habits={habits}
          catalog={catalog}
          onBack={() => setReviewing(false)}
          // Stay on the review after saving, so its confirmation is seen; the account refreshes underneath.
          onChanged={onChanged}
        />
      </Suspense>
    )
  }

  if (garden) {
    return (
      <Suspense fallback={<Screen><SeedLoader label="عم نحمّل حديقتك" className="self-center py-8" /></Screen>}>
        <Garden userId={userId} profile={profile} habits={habits} catalog={catalog} onBack={() => setGarden(false)} />
      </Suspense>
    )
  }

  if (ramadan) {
    return (
      <Suspense fallback={<Screen><SeedLoader label="عم نحمّل وضع رمضان" className="self-center py-8" /></Screen>}>
        <Ramadan
          userId={userId}
          timezone={tz}
          gender={profile.gender}
          onBack={() => setRamadan(false)}
          onGarden={() => {
            setRamadan(false)
            setGarden(true)
          }}
        />
      </Suspense>
    )
  }

  if (shaban) {
    return (
      <Suspense fallback={<Screen><SeedLoader label="عم نحمّل ميزات شعبان" className="self-center py-8" /></Screen>}>
        <Shaban userId={userId} timezone={tz} gender={profile.gender} onBack={() => setShaban(false)} />
      </Suspense>
    )
  }

  return (
    <Screen>
      <header className="flex flex-col gap-1 pt-4">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm text-muted">
            {greeting(localHour(tz))}، {profile.display_name}
          </p>
          <button type="button" aria-label="الأصوات" aria-pressed={soundEnabled} onClick={toggleSound}
            className="-me-2 flex size-12 shrink-0 items-center justify-center rounded-pill text-muted outline-none focus-visible:ring-2 focus-visible:ring-sky-strong">
            {soundEnabled ? <Volume2 aria-hidden className="size-5" /> : <VolumeX aria-hidden className="size-5" />}
          </button>
        </div>
        {viewing === 'today' ? (
          <h1 className="flex flex-wrap items-baseline gap-x-2 text-ink">
            <span className="font-display text-heading">اليوم</span>
            <span className="num text-day leading-none">{journey}</span>
            <span className="font-display text-heading">من رحلتك</span>
          </h1>
        ) : (
          <h1 className="flex flex-wrap items-baseline gap-x-2 text-ink">
            <span className="font-display text-heading">أمس، اليوم</span>
            <span className="num text-day leading-none">{Math.max(1, journey - 1)}</span>
          </h1>
        )}
        {viewing === 'today' && <RamadanCountdown days={countdownDays} />}
        {viewing === 'yesterday' && <p className="text-sm text-muted">تسجيل أمس مفتوح لحد الظهر.</p>}
      </header>

      {viewing === 'today' && <SubulTree compact className="mt-3" />}

      {viewing === 'today' && <WardBanner />}

      {viewing === 'today' && week && <WeekPath {...week} play={false} className="mt-3" />}

      <PreviewDateControl timezone={tz} />

      {!entry || (!absenceChecked && !stumble.failed) ? (
        <SeedLoader label="عم نحمّل يومك" className="self-center py-8" />
      ) : (
        <div className="flex flex-col gap-6 pt-6 pb-4">
          <GardenCard
            kept={kept}
            left={left}
            total={activeIds.length}
            celebrate={celebrate && viewing === 'today'}
            journeyDay={journey}
            sync={sync}
            rejected={rejected}
            hardDay={entry.hardDay}
            logged={Object.keys(entry.prayers).length + Object.keys(entry.habits).length > 0 || entry.hardDay}
            gender={profile.gender}
          />
          <PrayerChips
            day={day}
            entry={entry}
            gender={profile.gender}
            tz={tz}
            onLog={(prayer, status, source) => log([{ kind: 'prayer', day, key: prayer, value: status }], true, source)}
          />
          <section aria-labelledby="habits-title" className="flex flex-col gap-2">
            <h2 id="habits-title" className="text-sm text-muted">عاداتك</h2>
            {active.length === 0 ? (
              <HabitEmptyState />
            ) : (
              <ul className="divide-y divide-line rounded-card border border-line bg-surface">
                {active.map((a) => (
                  <HabitRow
                    key={`${day}-${a.habitId}`}
                    name={a.habit.name}
                    level={a.level}
                    levels={a.habit.levels}
                    done={entry.habits[a.habitId]}
                    onLog={(value, source, soundPlayed) =>
                      log([{ kind: 'habit', day, key: a.habitId, value }], true, source, soundPlayed)}
                  />
                ))}
              </ul>
            )}
          </section>

          {viewing === 'today' && firstOpenOffer && (
            <section aria-labelledby="reminder-offer" className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
              <h2 id="reminder-offer" className="text-base text-text">أضفت التطبيق لشاشتك، بدك يوصلك تذكير؟</h2>
              <div className="flex gap-2">
                <Button onClick={async () => { localStorage.setItem(REMINDER_OFFER_KEY, '1'); setPushState(await enablePush(userId)) }}>
                  {g(profile.gender, 'فعّل التذكير اليومي', 'فعّلي التذكير اليومي')}
                </Button>
                <Button variant="ghost" className="text-muted" onClick={() => { localStorage.setItem(REMINDER_OFFER_KEY, '1'); setPushState('unsupported') }}>لاحقًا</Button>
              </div>
            </section>
          )}

          {viewing === 'today' && <WeekCard userId={userId} today={today} gender={profile.gender} />}

          <div className="flex flex-col items-start">
            {!kept && !entry.hardDay && (
              <button type="button" onClick={async (event) => {
                void play('yeenak')
                await log(hardDayOps(day, activeIds, entry), false, event.currentTarget)
                if (hasStumble('fatigue')) openStumble('fatigue')
              }}
                className="min-h-12 rounded-input text-sm text-sky-strong underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-sky-strong">
                {g(profile.gender, 'اليوم صعب؟ خفّف للحد الأدنى', 'اليوم صعب؟ خفّفي للحد الأدنى')}
              </button>
            )}
            {viewing === 'today' && canLogYesterday && (
              <button type="button" onClick={() => { setViewing('yesterday'); setCelebrate(false) }}
                className="min-h-12 rounded-input text-sm text-sky-strong underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-sky-strong">
                تسجيل أمس (لحد الظهر)
              </button>
            )}
            {viewing === 'yesterday' && (
              <button type="button" onClick={() => { setViewing('today'); setCelebrate(false) }}
                className="flex min-h-12 items-center gap-1.5 rounded-input text-sm text-sky-strong outline-none focus-visible:ring-2 focus-visible:ring-sky-strong">
                <ArrowRight aria-hidden className="size-4" /> رجوع لليوم
              </button>
            )}
          </div>

          {viewing === 'today' && (
            <nav aria-label="أكثر" className="flex flex-col">
              <ul className="divide-y divide-line border-y border-line">
                {(stumble.messages?.length ?? 0) > 0 && <MoreRow onClick={() => openStumble()}>إذا تعثّرت</MoreRow>}
                <MoreRow onClick={() => leaveFor(setReviewing)}>مراجعة الأسبوع</MoreRow>
                <MoreRow onClick={() => leaveFor(setGarden)}>حديقتي وتقدّمي</MoreRow>
                {monthOf(seasonDate) === 'shaban' && <MoreRow onClick={() => leaveFor(setShaban)}>ميزات شعبان والقرآن</MoreRow>}
                {(monthOf(seasonDate) === 'ramadan' || monthOf(seasonDate) === 'shawwal') && (
                  <MoreRow onClick={() => leaveFor(setRamadan)}>وضع رمضان</MoreRow>
                )}
                {pushOptInAvailable() && pushState !== 'enabled' && pushState !== 'denied' && (
                  <MoreRow onClick={async () => setPushState(await enablePush(userId))}>
                    {g(profile.gender, 'فعّل التذكير اليومي', 'فعّلي التذكير اليومي')}
                  </MoreRow>
                )}
                {pushState === 'enabled' && (
                  <MoreRow quiet onClick={async () => { await disablePush(); setPushState('idle') }}>
                    {g(profile.gender, 'أوقف التذكير اليومي', 'أوقفي التذكير اليومي')}
                  </MoreRow>
                )}
              </ul>
              {pushState === 'denied' && <p className="pt-2 text-sm text-muted">التذكير مسكّر من إعدادات المتصفح، وما رح نطلبه مرة ثانية.</p>}
            </nav>
          )}
        </div>
      )}
    </Screen>
  )
}

/** One quiet row in the list of things one tap away (DESIGN.md: never more than the essentials on Today). */
function MoreRow({ children, onClick, quiet = false }: { children: ReactNode; onClick: () => void; quiet?: boolean }) {
  return (
    <li>
      <button type="button" onClick={onClick}
        className={cn('flex min-h-12 w-full items-center justify-between gap-3 rounded-input text-start text-base outline-none focus-visible:ring-2 focus-visible:ring-sky-strong',
          quiet ? 'text-muted' : 'text-text')}>
        {children}
        <ChevronLeft aria-hidden className="size-4 shrink-0 text-muted" />
      </button>
    </li>
  )
}

// ---------- Garden card ----------

function GardenCard({
  kept, left, total, celebrate, journeyDay, sync, rejected, hardDay, logged, gender,
}: {
  gender: Profile['gender']
  logged: boolean
  kept: boolean
  left: number
  total: number
  celebrate: boolean
  journeyDay: number
  sync: SyncState
  rejected: number
  hardDay: boolean
}) {
  const reduce = useReducedMotion()
  const [message, setMessage] = useState<DailyMessage | null>(null)
  const [opened, setOpened] = useState(false)

  useEffect(() => {
    if (!kept) return
    let alive = true
    getDailyMessage(journeyDay).then((m) => alive && setMessage(m), () => undefined)
    return () => {
      alive = false
    }
  }, [kept, journeyDay])

  return (
    <section aria-live="polite" className="flex flex-col gap-3 rounded-card bg-growth-soft p-4">
      <div className="flex items-center gap-4">
        {kept ? (
          <DayKept trigger={celebrate ? 1 : 0} size={80} className="shrink-0" />
        ) : (
          <DayPlant done={total - left} total={total} />
        )}
        {kept ? (
          <div className="flex flex-1 flex-col">
            <p className="font-display text-heading text-ink">يومك محفوظ</p>
            {hardDay && <p className="text-sm text-muted">بالحد الأدنى، وهذا يكفي اليوم.</p>}
          </div>
        ) : (
          <div className="flex flex-1 flex-col gap-3">
            <p className="text-base text-text">{habitsLeft(left)}</p>
            <div className="h-2 overflow-hidden rounded-pill bg-surface" role="progressbar" aria-label="تقدّم اليوم"
              aria-valuemin={0} aria-valuemax={total} aria-valuenow={total - left}>
              <motion.div className="h-full rounded-pill bg-growth" initial={false}
                animate={{ width: `${total ? ((total - left) / total) * 100 : 0}%` }}
                transition={{ duration: 0.25, ease: EASE }} />
            </div>
          </div>
        )}
      </div>

      {kept && message && (
        <div className="flex flex-col gap-2">
          {!opened ? (
            <button type="button" onClick={() => { tap(); void play('paper'); setOpened(true) }}
              className="min-h-12 self-start rounded-input text-sm text-sky-strong underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-strong">
              {g(gender, 'افتح رسالة اليوم', 'افتحي رسالة اليوم')}
            </button>
          ) : (
            <motion.figure initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
              transition={{ duration: 0.6, ease: EASE }} className="overflow-hidden rounded-input bg-surface p-4">
              <blockquote className="font-quote text-title leading-[1.9] text-text">{message.body}</blockquote>
              {message.source && <figcaption className="pt-2 text-sm text-muted">{message.source}</figcaption>}
            </motion.figure>
          )}
        </div>
      )}

      <SyncNote sync={sync} rejected={rejected} logged={logged} />
    </section>
  )
}

// The welcome page's leaves (src/features/welcome/plant.tsx), so the day's plant and the welcome plant are one family.
const DAY_LEAVES = [
  { d: 'M80 134 C62 132 52 118 55 104 C72 105 82 120 80 134Z', origin: '80px 134px' },
  { d: 'M80 112 C98 110 108 96 105 82 C88 84 79 98 80 112Z', origin: '80px 112px' },
  { d: 'M80 90 C66 88 59 77 61 66 C74 68 81 78 80 90Z', origin: '80px 90px' },
] as const

/**
 * Today's plant: a stem in soil that puts out a leaf for each part of the day logged, until the day
 * is kept (then DayKept takes its place). Never wilts: nothing logged is simply a seedling stem. Reduced motion: still.
 */
function DayPlant({ done, total }: { done: number; total: number }) {
  const reduce = useReducedMotion()
  const leaves = total ? Math.round((Math.min(done, total) / total) * DAY_LEAVES.length) : 0
  return (
    <svg viewBox="40 56 80 108" className="h-20 w-15 shrink-0" aria-hidden fill="none">
      <path d="M50 158 H110" stroke="var(--muted)" strokeOpacity="0.4" strokeWidth="3" strokeLinecap="round" />
      <path d={leaves ? 'M80 158 V 96' : 'M80 158 V 126'} stroke="var(--growth)" strokeWidth="3.5" strokeLinecap="round" />
      {!leaves && (
        <>
          <path d="M80 134 C80 124 88 119 96 119 C96 128 89 134 80 134Z" fill="var(--growth)" opacity="0.8" />
          <path d="M80 140 C80 131 73 127 66 127 C66 135 72 140 80 140Z" fill="var(--growth)" opacity="0.6" />
        </>
      )}
      {DAY_LEAVES.slice(0, leaves).map((leaf, i) => (
        <motion.path key={leaf.d} d={leaf.d} fill="var(--growth)" opacity={i === DAY_LEAVES.length - 1 ? 1 : 0.8}
          initial={reduce ? false : { scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: i === DAY_LEAVES.length - 1 ? 1 : 0.8 }}
          transition={{ duration: 0.25, ease: EASE }}
          style={{ transformOrigin: leaf.origin, transformBox: 'view-box' }} />
      ))}
    </svg>
  )
}

function SyncNote({ sync, rejected, logged }: { sync: SyncState; rejected: number; logged: boolean }) {
  // Nothing to report on an untouched day: «محفوظ» only means something after a write.
  if (!logged && sync === 'saved' && rejected === 0) return null
  return (
    <div className="flex flex-col gap-1 text-xs text-muted" role="status">
      {sync === 'offline' ? (
        <p className="flex items-center gap-1.5">
          <CloudOff aria-hidden className="size-3.5" /> محفوظ على جهازك، وبيوصل لما يرجع النت.
        </p>
      ) : sync === 'pending' ? (
        <p>عم نحفظ…</p>
      ) : (
        <p className="flex items-center gap-1.5">
          <Check aria-hidden className="size-3.5" /> محفوظ
        </p>
      )}
      {rejected > 0 && <p>في تسجيل قديم فات وقته فما وصل، بس ضل محفوظ على جهازك.</p>}
    </div>
  )
}

// ---------- Prayers ----------

const STATUS_LABEL: Record<PrayerStatus, string> = {
  jamaah: 'جماعة', on_time: 'بوقتها', late: 'متأخرة', missed: 'فاتتني', excused: 'معذورة',
}

function PrayerChips({
  day, entry, gender, tz, onLog,
}: {
  day: string
  entry: DayEntry
  gender: Profile['gender']
  tz: string
  onLog: (p: Prayer, s: PrayerStatus | null, source: HTMLElement) => void
}) {
  const [open, setOpen] = useState<Prayer | null>(null)
  // Only a chip the person opened may animate; values arriving from the device or server never do.
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set())
  const [place, setPlace] = useState<Place | null>(() => placeFor(tz))
  const times = useMemo(() => (place ? prayerTimes(day, place) : null), [day, place])
  // A prayer's outline turns dashed once its time comes; checked each minute.
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(id)
  }, [])
  const statuses: PrayerStatus[] = gender === 'male' ? ['jamaah', 'on_time', 'late', 'missed'] : ['on_time', 'late', 'missed', 'excused']

  return (
    <section aria-labelledby="prayers-title" className="flex flex-col gap-3">
      <h2 id="prayers-title" className="sr-only">الصلوات</h2>
      <div className="grid grid-cols-5 gap-1">
        {PRAYERS.map((p) => {
          const status = entry.prayers[p]
          return (
            <button key={`${day}-${p}`} type="button" aria-expanded={open === p} onClick={() => { setTouched((t) => new Set(t).add(`${day}-${p}`)); setOpen(open === p ? null : p) }}
              aria-label={`${PRAYER_NAMES[p]}${status ? `: ${STATUS_LABEL[status]}` : ''}`}
              className="group flex flex-col items-center gap-1 rounded-card py-1 outline-none focus-visible:ring-2 focus-visible:ring-sky-strong">
              <PrayerDot status={status} live={touched.has(`${day}-${p}`)} selected={open === p} due={!times || times[p].getTime() <= now} />
              <span className={cn('text-sm', status ? 'text-text' : 'text-muted')}>{PRAYER_NAMES[p]}</span>
              {times && <span className="num text-xs text-muted">{formatTime(times[p], tz)}</span>}
            </button>
          )
        })}
      </div>
      {!place && (
        <button type="button" onClick={() => requestPlace().then(setPlace, () => undefined)}
          className="min-h-12 self-start text-sm text-sky-strong underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-strong">
          أوقات الصلاة حسب موقعي
        </button>
      )}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div key={open} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.15, ease: EASE }}
            role="radiogroup" aria-label={`صلاة ${PRAYER_NAMES[open]}`}
            className="flex flex-wrap gap-2 rounded-card border border-line bg-surface p-3">
            {statuses.map((s) => (
              <button key={s} type="button" role="radio" aria-checked={entry.prayers[open] === s}
                onClick={(event) => { void play('bead'); onLog(open, s, event.currentTarget); setOpen(null) }}
                className={cn(
                  'flex h-12 min-w-16 flex-1 items-center justify-center rounded-pill border px-3 text-sm outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-sky-strong',
                  entry.prayers[open] === s ? 'border-ink bg-ink text-paper' : 'border-line text-text',
                )}>
                {STATUS_LABEL[s]}
              </button>
            ))}
            {entry.prayers[open] && (
              <button type="button" onClick={(event) => { onLog(open, null, event.currentTarget); setOpen(null) }}
                className="h-12 w-full rounded-pill text-sm text-muted outline-none focus-visible:ring-2 focus-visible:ring-sky-strong">
                مسح
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

function PrayerDot({ status, live, selected, due }: { status: PrayerStatus | undefined; live: boolean; selected: boolean; due: boolean }) {
  const ring = selected ? 'ring-2 ring-sky-strong ring-offset-2 ring-offset-paper' : ''
  const on = status === 'on_time' || status === 'jamaah'
  // PrayerCheck stays mounted (hidden when off) so it can see the change from off to on.
  return (
    <span className={cn('relative flex size-12 items-center justify-center rounded-pill', ring)}>
      <PrayerCheck key={live ? 'live' : String(on)} checked={on} size={56} className={cn('shrink-0', !on && 'invisible')} />
      {!on && <span className="absolute inset-0"><OtherDot status={status} due={due} /></span>}
    </span>
  )
}

function OtherDot({ status, due }: { status: PrayerStatus | undefined; due: boolean }) {
  const base = 'flex size-12 items-center justify-center rounded-pill border-2 transition-colors duration-250 ease-calm'
  // Not logged yet: a quiet solid ring until its time comes, then the dashed "still open" outline (never red).
  if (!status) return <span className={cn(base, 'bg-transparent border-muted/80', due && 'border-dashed')} />
  if (status === 'late') return <span className={cn(base, 'border-growth bg-growth-soft text-growth')}><Clock className="size-5" aria-hidden /></span>
  if (status === 'excused') return <span className={cn(base, 'border-line bg-surface text-muted')}><Moon className="size-5" aria-hidden /></span>
  // Missed is never red (DESIGN.md): a quiet dashed outline.
  return <span className={cn(base, 'border-dashed border-muted/60 bg-surface text-muted')}><Minus className="size-5" aria-hidden /></span>
}

// ---------- Habits ----------

function HabitRow({
  name, level, levels, done, onLog,
}: {
  name: string
  level: number
  levels: string[]
  done: number | undefined
  onLog: (value: number | null, source: HTMLElement, soundPlayed: boolean) => void
}) {
  const [open, setOpen] = useState(false)
  const [drops, setDrops] = useState(0)
  const reduce = useReducedMotion()
  const logged = done !== undefined
  /** A tap that logs the habit waters it. */
  const tapLog = (value: number | null, source: HTMLElement) => {
    const soundPlayed = !logged && value !== null
    if (soundPlayed) {
      setDrops((n) => n + 1)
      void play('drop')
    }
    onLog(value, source, soundPlayed)
  }
  const note = !logged ? levels[level] : done >= level ? levels[level] : `الحد الأدنى: ${levels[0]}`

  return (
    <li>
      <div className="flex min-h-16 items-center gap-3 ps-3 pe-2">
        <Watering trigger={drops} size={32} className="shrink-0" />
        <button type="button" aria-expanded={level > 0 ? open : undefined} onClick={(event) => (level > 0 ? setOpen(!open) : tapLog(logged ? null : 0, event.currentTarget))}
          className="flex flex-1 flex-col items-start rounded-input py-3 text-start outline-none focus-visible:ring-2 focus-visible:ring-sky-strong">
          <span className="text-base text-text">{name}</span>
          <span className="text-sm text-muted">{note}</span>
        </button>
        <button type="button" role="checkbox" aria-checked={logged} aria-label={`${name}: ${logged ? 'تم' : 'لسا'}`}
          onClick={(event) => { setOpen(false); tapLog(logged ? null : level, event.currentTarget) }}
          className="flex size-12 shrink-0 items-center justify-center rounded-pill outline-none focus-visible:ring-2 focus-visible:ring-sky-strong">
          <span className={cn('flex size-9 items-center justify-center rounded-pill border-2 transition-colors duration-150',
            logged ? 'border-growth bg-growth text-paper' : 'border-muted/80')}>
            {logged && (
              <svg viewBox="0 0 24 24" className="size-5" aria-hidden fill="none">
                <motion.path d="M5 12.5 L10 17 L19 7.5" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round"
                  initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.15, ease: EASE }} />
              </svg>
            )}
          </span>
        </button>
      </div>
      {open && level > 0 && (
        <div className="flex flex-col gap-2 border-t border-line p-3" role="radiogroup" aria-label={`${name} اليوم`}>
          {[
            { value: level, label: levels[level], hint: 'مستواك' },
            { value: 0, label: levels[0], hint: 'الحد الأدنى' },
          ].map((o) => (
            <button key={o.value} type="button" role="radio" aria-checked={done === o.value}
              onClick={(event) => { tapLog(o.value, event.currentTarget); setOpen(false) }}
              className={cn('flex min-h-12 items-center justify-between gap-2 rounded-input border px-3 text-start outline-none focus-visible:ring-2 focus-visible:ring-sky-strong',
                done === o.value ? 'border-ink' : 'border-line')}>
              <span className="text-base text-text">{o.label}</span>
              <span className="text-xs text-muted">{o.hint}</span>
            </button>
          ))}
          {logged && (
            <button type="button" onClick={(event) => { onLog(null, event.currentTarget, false); setOpen(false) }}
              className="min-h-12 rounded-input text-sm text-muted outline-none focus-visible:ring-2 focus-visible:ring-sky-strong">
              لسا ما عملتها
            </button>
          )}
        </div>
      )}
    </li>
  )
}
