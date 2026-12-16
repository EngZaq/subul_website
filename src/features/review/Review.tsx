import { ArrowRight, Check, RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ErrorNote, Lede, Screen, Title } from '@/components/screen'
import { Button } from '@/components/ui/button'
import {
  getCurriculumWeek,
  getHabitWeek,
  getWeeklyReviews,
  saveHabits,
  saveWeeklyReview,
  type CatalogHabit,
  type Gender,
  type MyHabit,
} from '@/lib/data'
import { g } from '@/lib/gender'
import { addDays, localDay } from '@/lib/time'
import { ACTIVE_CAP, monthOf, weeklySuggestion, canOpenNewHabit, type Decision } from '@/lib/journey'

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
  const [saved, setSaved] = useState(false)
  const [question, setQuestion] = useState('')
  const [canAddHabit, setCanAddHabit] = useState(false)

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
        if (alive) setError('ما قدرنا نجيب مراجعة الأسبوع.')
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
      (week) => alive && setQuestion(week ? g(gender, ...week.reviewQuestion) : ''),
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
      const next = [...habits]
      for (const habit of next) {
        const decision = decisions[habit.habitId] ?? weeklySuggestion(
          habit.level,
          stats[habit.habitId]?.daysAtLevel ?? 0,
          stats[habit.habitId]?.daysKept ?? 0,
        )
        const habitStats = stats[habit.habitId] ?? { daysAtLevel: 0, daysKept: 0 }
        await saveWeeklyReview(userId, habit.habitId, start, habitStats, decision)
        if (decision === 'up') habit.level = Math.min(3, habit.level + 1)
        if (decision === 'down') habit.level = Math.max(0, habit.level - 1)
      }
      await saveHabits(userId, next.map((habit) => ({ habitId: habit.habitId, level: habit.level })))
      setSaved(true)
      onChanged()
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

  return (
    <Screen>
      <div className="flex flex-col gap-6 pt-4 pb-4">
        <button type="button" onClick={onBack} className="flex min-h-12 items-center gap-1.5 self-start rounded-input text-sm text-sky-strong outline-none focus-visible:ring-2 focus-visible:ring-sky-strong">
          <ArrowRight aria-hidden className="size-4" />
          رجوع لليوم
        </button>
        <header className="flex flex-col gap-2">
          <Title>مراجعة الأسبوع</Title>
          <Lede>{g(gender, 'شوف رحلتك بهدوء، وخليك أنت اللي تختار الخطوة الجاية.', 'شوفي رحلتك بهدوء، وخليكِ إنتِ اللي تختاري الخطوة الجاية.')}</Lede>
        </header>

        {error && (
          <div className="flex flex-col gap-3">
            <ErrorNote>{error}</ErrorNote>
            <Button variant="outline" size="lg" onClick={() => window.location.reload()}>
              <RefreshCw aria-hidden />
              {g(gender, 'جرّب', 'جرّبي')} كمان مرة
            </Button>
          </div>
        )}

        {loading ? (
          <div aria-busy="true" aria-label="عم نحمّل المراجعة" className="flex flex-col gap-3">
            {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-card bg-surface" />)}
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-3">
              {habits.map((habit) => {
                const catalogHabit = catalog.find((item) => item.id === habit.habitId)
                if (!catalogHabit) return null
                const habitStats = stats[habit.habitId] ?? { daysAtLevel: 0, daysKept: 0 }
                const suggestion = weeklySuggestion(habit.level, habitStats.daysAtLevel, habitStats.daysKept)
                const chosen = decisions[habit.habitId] ?? suggestion
                const choices: Decision[] = habit.level > 0
                  ? ['down', 'stay', 'up']
                  : ['stay', 'up']
                return (
                  <section key={habit.habitId} className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-base text-text">{catalogHabit.name}</h2>
                        <p className="text-sm text-muted">
                          تمّ مستواك <span className="num">{habitStats.daysAtLevel}</span> من 7 أيام ·
                          {' '}استمراريتّه <span className="num">{habitStats.daysKept}</span> من 7
                        </p>
                      </div>
                      {chosen === 'stay' && <Check aria-label="اختيار البقاء" className="size-5 shrink-0 text-growth" />}
                    </div>
                    <fieldset className="grid grid-cols-1 gap-2">
                      <legend className="sr-only">قرار عادة {catalogHabit.name}</legend>
                      {choices
                        .filter((choice) => choice !== 'up' || habit.level < 3)
                        .map((choice) => (
                          <Button
                            key={choice}
                            type="button"
                            variant={chosen === choice ? 'default' : 'outline'}
                            size="lg"
                            aria-pressed={chosen === choice}
                            onClick={() => setDecisions((current) => ({ ...current, [habit.habitId]: choice }))}
                          >
                            {choice === 'up' ? g(gender, 'ارفع المستوى', 'ارفعي المستوى') : choice === 'down' ? g(gender, 'خفّف للحد الأدنى', 'خفّفي للحد الأدنى') : g(gender, 'ابقى هون', 'ابقي هون')}
                          </Button>
                        ))}
                    </fieldset>
                  </section>
                )
              })}
            </div>

            {question && (
              <section className="rounded-card bg-gold-soft p-4">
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

            {saved && <p role="status" className="rounded-input border border-growth/30 bg-growth-soft px-4 py-3 text-sm text-growth">راجعت أسبوعك وحفظنا قرارك.</p>}

            <Button type="button" size="lg" onClick={() => void save()} disabled={saving}>
              <Check aria-hidden />
              {saving ? 'عم نحفظ...' : g(gender, 'احفظ مراجعة الأسبوع', 'احفظي مراجعة الأسبوع')}
            </Button>
          </>
        )}
      </div>
    </Screen>
  )
}
