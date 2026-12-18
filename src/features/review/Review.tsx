import { SeedLoader, WeekPath } from '@/components/motion'
import { ArrowRight, Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ErrorNote, Lede, Screen, Title } from '@/components/screen'
import { Button } from '@/components/ui/button'
import { StagePlant } from '@/components/stage-plant'
import {
  getCurriculumWeek,
  getProgressSnapshot,
  getHabitWeek,
  getWeeklyReviews,
  saveHabits,
  saveWeeklyReview,
  type CatalogHabit,
  type Gender,
  type MyHabit,
} from '@/lib/data'
import { g } from '@/lib/gender'
import { weekDays } from '@/features/today/week'
import { addDays, localDay } from '@/lib/time'
import { ACTIVE_CAP, gardenStage, monthOf, weeklySuggestion, canOpenNewHabit, type Decision } from '@/lib/journey'
import { cn } from '@/lib/utils'
import { play } from '@/lib/sound'

function weekStart(today: string): string {
  const date = new Date(`${today}T00:00:00Z`)
  const mondayOffset = (date.getUTCDay() + 6) % 7
  return addDays(today, -mondayOffset)
}

export function Review({
  userId,
  timezone,
  gender,
  habits,
  catalog,
  onBack,
  onChanged,
}: {
  userId: string
  timezone: string
  gender: Gender
  habits: MyHabit[]
  catalog: CatalogHabit[]
  onBack: () => void
  onChanged: () => void
}) {
  const today = localDay(timezone)
  const start = weekStart(today)
  const [stats, setStats] = useState<Record<string, { daysAtLevel: number; daysKept: number }>>({})
  const [decisions, setDecisions] = useState<Record<string, Decision>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [loadFailed, setLoadFailed] = useState(false)
  const [saved, setSaved] = useState(false)
  const [question, setQuestion] = useState('')
  const [canAddHabit, setCanAddHabit] = useState(false)
  const [keptDays, setKeptDays] = useState<string[] | null>(null)

  // Decoration over the review: without it the review still works.
  useEffect(() => {
    let alive = true
    getProgressSnapshot(habits.map((habit) => habit.habitId), start, today).then(
      (progress) => alive && setKeptDays(progress.keptDays),
      () => {},
    )
    return () => {
      alive = false
    }
  }, [habits, start, today])

  useEffect(() => {
    if (keptDays !== null) void play('step')
  }, [keptDays])

  useEffect(() => {
    let alive = true
    void (async () => {
      setLoading(true)
      setError('')
      try {
        const active = habits.map((habit) => habit.habitId)
        const levels = Object.fromEntries(habits.map((habit) => [habit.habitId, habit.level]))
        const [week, reviews] = await Promise.all([
          getHabitWeek(active, start, today, levels),
          getWeeklyReviews(start),
        ])
        if (!alive) return
        const previous = await getHabitWeek(active, addDays(start, -7), addDays(start, -1), levels)
        if (!alive) return
        setStats(Object.fromEntries(week.map((row) => [row.habitId, {
          daysAtLevel: row.daysAtLevel,
          daysKept: row.daysKept,
        }])))
        setDecisions(Object.fromEntries(reviews.map((row) => [row.habitId, row.decision])))
        const lastTwoWeeksKept = habits.map((habit) => [
          previous.find((row) => row.habitId === habit.habitId)?.daysKept ?? 0,
          week.find((row) => row.habitId === habit.habitId)?.daysKept ?? 0,
        ])
        setCanAddHabit(
          habits.length < ACTIVE_CAP[monthOf(today)]
          && canOpenNewHabit(monthOf(today), lastTwoWeeksKept),
        )
      } catch {
        if (alive) {
          setError('ما قدرنا نجيب مراجعة الأسبوع.')
          setLoadFailed(true)
        }
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [habits, start, today, gender])

  // Extra to the review itself: if it cannot be fetched, the review still works.
  useEffect(() => {
    let alive = true
    getCurriculumWeek(today).then(
      (week) => alive && setQuestion(week ? g(gender, week.reviewQuestion.m, week.reviewQuestion.f) : ''),
      () => {},
    )
    return () => {
      alive = false
    }
  }, [today, gender])

  async function save() {
    setSaving(true)
    setError('')
    setSaved(false)
    try {
      // A level changes only when the person chose it (PRODUCT.md: always their choice); untouched means stay.
      const next = habits.map((habit) => ({ ...habit }))
      let leveledUp = false
      for (const habit of next) {
        const decision = decisions[habit.habitId] ?? 'stay'
        const habitStats = stats[habit.habitId] ?? { daysAtLevel: 0, daysKept: 0 }
        await saveWeeklyReview(userId, habit.habitId, start, habitStats, decision)
        if (decision === 'up') {
          const nextLevel = Math.min(3, habit.level + 1)
          leveledUp ||= nextLevel > habit.level
          habit.level = nextLevel
        }
        if (decision === 'down') habit.level = Math.max(0, habit.level - 1)
      }
      await saveHabits(userId, next.map((habit) => ({ habitId: habit.habitId, level: habit.level })))
      setSaved(true)
      onChanged()
      if (leveledUp) {
        void play('birds')
        void play('mashallah')
      }
    } catch {
      setError(`ما تمّ حفظ المراجعة. ${g(gender, 'جرّب', 'جرّبي')} كمان مرة.`)
    } finally {
      setSaving(false)
    }
  }

  async function addHabit(habitId: string) {
    setSaving(true)
    setError('')
    try {
      await saveHabits(userId, [...habits, { habitId, level: 0 }].map((habit) => ({
        habitId: habit.habitId,
        level: habit.level,
      })))
      setSaved(true)
      onChanged()
    } catch {
      setError(`ما قدرنا نضيف العادة. ${g(gender, 'جرّب', 'جرّبي')} كمان مرة.`)
    } finally {
      setSaving(false)
    }
  }

  const month = monthOf(today)
  const label = (choice: Decision) =>
    choice === 'up' ? g(gender, 'ارفع المستوى', 'ارفعي المستوى')
      : choice === 'down' ? g(gender, 'خفّف للحد الأدنى', 'خفّفي للحد الأدنى')
        : g(gender, 'ابقى هون', 'ابقي هون')

  return (
    <Screen
      footer={loading ? undefined : loadFailed ? (
        // Without the week's numbers there is nothing to save: retry the load instead.
        <Button type="button" size="lg" variant="outline" onClick={() => window.location.reload()}>
          {g(gender, 'جرّب', 'جرّبي')} كمان مرة
        </Button>
      ) : saved ? (
        <p role="status" className="flex min-h-14 items-center justify-center gap-2 rounded-input bg-growth-soft text-base text-growth">
          <Check aria-hidden className="size-5" /> راجعت أسبوعك وحفظنا قرارك.
        </p>
      ) : (
        <Button type="button" size="lg" onClick={() => void save()} disabled={saving}>
          <Check aria-hidden />
          {saving ? 'عم نحفظ...' : error ? `${g(gender, 'جرّب', 'جرّبي')} كمان مرة` : g(gender, 'احفظ مراجعة الأسبوع', 'احفظي مراجعة الأسبوع')}
        </Button>
      )}
    >
      <div className="flex flex-col gap-6 pt-4 pb-4">
        <button type="button" onClick={onBack} className="flex min-h-12 items-center gap-1.5 self-start rounded-input text-sm text-sky-strong outline-none focus-visible:ring-2 focus-visible:ring-sky-strong">
          <ArrowRight aria-hidden className="size-4" />
          رجوع لليوم
        </button>
        <header className="flex flex-col gap-2">
          <Title>مراجعة الأسبوع</Title>
          <Lede>{g(gender, 'شوف رحلتك بهدوء، وخليك أنت اللي تختار الخطوة الجاية.', 'شوفي رحلتك بهدوء، وخليكِ إنتِ اللي تختاري الخطوة الجاية.')}</Lede>
        </header>

        {keptDays && <WeekPath {...weekDays(today, new Set(keptDays), new Set())} />}

        {error && <ErrorNote>{error}</ErrorNote>}

        {loading ? (
          <SeedLoader label="عم نحمّل المراجعة" className="self-center py-8" />
        ) : loadFailed ? null : (
          <>
            <ul className="divide-y divide-line border-y border-line">
              {habits.map((habit) => {
                const catalogHabit = catalog.find((item) => item.id === habit.habitId)
                if (!catalogHabit) return null
                const habitStats = stats[habit.habitId] ?? { daysAtLevel: 0, daysKept: 0 }
                const suggestion = weeklySuggestion(habit.level, habitStats.daysAtLevel, habitStats.daysKept)
                const chosen = decisions[habit.habitId] ?? 'stay'
                // "Up" only after a steady week (PRODUCT.md); "down" only above the minimum.
                const choices: Decision[] = [
                  'stay',
                  ...(suggestion === 'up' && habit.level < 3 ? (['up'] as const) : []),
                  ...(habit.level > 0 ? (['down'] as const) : []),
                ]
                return (
                  <li key={habit.habitId} className="flex gap-3 py-4">
                    <StagePlant stage={gardenStage(habit.level, month)} className="w-12 shrink-0 self-start" />
                    <div className="flex flex-1 flex-col gap-3">
                      <div>
                        <h2 className="text-base text-text">{catalogHabit.name}</h2>
                        <p className="text-sm text-muted">
                          تمّ مستواك <span className="num">{habitStats.daysAtLevel}</span> من 7 أيام ·
                          {' '}استمراريته <span className="num">{habitStats.daysKept}</span> من 7
                        </p>
                      </div>
                      {choices.length === 1 ? (
                        <p className="text-sm text-muted">مكمّلين على نفس المستوى، وبنراجع الأسبوع الجاي.</p>
                      ) : (
                      <fieldset className="flex flex-col gap-2">
                        <legend className="sr-only">قرار عادة {catalogHabit.name}</legend>
                        {choices.map((choice) => (
                          <button
                            key={choice}
                            type="button"
                            aria-pressed={chosen === choice}
                            onClick={() => { setSaved(false); setDecisions((current) => ({ ...current, [habit.habitId]: choice })) }}
                            className={cn(
                              'flex min-h-12 items-center justify-between gap-2 rounded-input border px-3 text-start text-base outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-sky-strong',
                              chosen === choice ? 'border-ink text-ink' : 'border-muted/70 text-text',
                            )}
                          >
                            {label(choice)}
                            <span className="flex items-center gap-2">
                              {choice === suggestion && choice !== 'stay' && <span className="text-xs text-muted">مقترح</span>}
                              {chosen === choice && <Check aria-hidden className="size-4" />}
                            </span>
                          </button>
                        ))}
                      </fieldset>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>

            {question && (
              <section className="flex flex-col gap-1">
                <h2 className="text-title text-ink">سؤال الأسبوع</h2>
                <p className="text-base text-text">{question}</p>
              </section>
            )}

            {canAddHabit && (
              <section className="flex flex-col gap-3">
                <h2 className="text-title text-ink">عادة جديدة</h2>
                <p className="text-sm text-muted">بنقدر نفتح عادة واحدة بهالمرحلة لما {g(gender, 'تكون جاهز', 'تكوني جاهزة')}.</p>
                <div className="flex flex-col gap-2">
                  {catalog
                    .filter((item) => !habits.some((habit) => habit.habitId === item.id))
                    .slice(0, 3)
                    .map((item) => (
                      <Button key={item.id} type="button" variant="outline" size="lg" onClick={() => void addHabit(item.id)} disabled={saving}>
                        أضيف «{item.name}»
                      </Button>
                    ))}
                </div>
              </section>
            )}

          </>
        )}
      </div>
    </Screen>
  )
}
