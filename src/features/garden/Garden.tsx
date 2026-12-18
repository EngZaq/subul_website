import { DayKept, SeedLoader } from '@/components/motion'
import { ArrowRight, Check, RefreshCw } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { ErrorNote, Lede, Screen, Title } from '@/components/screen'
import { StagePlant } from '@/components/stage-plant'
import { Button } from '@/components/ui/button'
import { milestoneCopy, stageLabel } from '@/features/today/copy'
import {
  getProgressSnapshot,
  getReflectionAnswers,
  saveReflectionAnswer,
  type CatalogHabit,
  type MyHabit,
  type Profile,
} from '@/lib/data'
import { g } from '@/lib/gender'
import { cn } from '@/lib/utils'
import { addDays, localDay } from '@/lib/time'
import { daysBetween, gardenStage, keptStats, milestoneReached, monthOf } from '@/lib/journey'
import { PreviewDateControl } from '@/components/preview-date-control'
import { previewDay } from '@/lib/preview-date'
import { play } from '@/lib/sound'

export function Garden({
  userId,
  profile,
  habits,
  catalog,
  onBack,
}: {
  userId: string
  profile: Profile
  habits: MyHabit[]
  catalog: CatalogHabit[]
  onBack: () => void
}) {
  const gender = profile.gender
  const today = localDay(profile.timezone)
  // The map starts the day they joined (at most 90 days back): no "incomplete" days from before.
  const joined = habits.map((habit) => habit.startedOn).sort()[0] ?? today
  const shown = Math.min(90, Math.max(1, daysBetween(joined, today) + 1))
  const from = addDays(today, -(shown - 1))
  const [keptDays, setKeptDays] = useState<string[]>([])
  const [before, setBefore] = useState('')
  const [after, setAfter] = useState('')
  const [beforeSaved, setBeforeSaved] = useState<string | null>(null)
  const [afterSaved, setAfterSaved] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [justSaved, setJustSaved] = useState(false)

  useEffect(() => {
    let alive = true
    void (async () => {
      setLoading(true)
      setError('')
      try {
        const habitIds = habits.map((habit) => habit.habitId)
        const [progress, beforeAnswer, afterAnswer] = await Promise.all([
          getProgressSnapshot(habitIds, from, today),
          getReflectionAnswers('before'),
          getReflectionAnswers('after'),
        ])
        if (!alive) return
        setKeptDays(progress.keptDays)
        setBeforeSaved(beforeAnswer)
        setAfterSaved(afterAnswer)
        setBefore(beforeAnswer ?? '')
        setAfter(afterAnswer ?? '')
      } catch {
        if (alive) setError(`ما قدرنا نجيب تقدّمك. ${g(gender, 'جرّب', 'جرّبي')} كمان مرة.`)
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [habits, from, today, gender])

  const stats = useMemo(() => keptStats(keptDays, today), [keptDays, today])
  const month = monthOf(previewDay(profile.timezone))
  const milestone = milestoneReached(stats.run) ? milestoneCopy(stats.run, gender) : null
  useEffect(() => {
    if (!loading && milestone) void play('thabbit')
  }, [loading, milestone])

  // Progressive reveal: "what changed in you" is asked from Ramadan on, or once answered.
  const askAfter = month === 'ramadan' || month === 'shawwal' || month === 'after' || Boolean(afterSaved)
  const ORDER = ['seed', 'sprout', 'sapling', 'tree', 'fruiting'] as const
  const tallest = ORDER[Math.max(0, ...habits.map((habit) => ORDER.indexOf(gardenStage(habit.level, month))))]
  const keptSet = useMemo(() => new Set(keptDays), [keptDays])

  async function saveAnswers() {
    setSaving(true)
    setSaveError('')
    setJustSaved(false)
    try {
      if (before.trim()) await saveReflectionAnswer(userId, 'before', before)
      if (after.trim()) await saveReflectionAnswer(userId, 'after', after)
      setBeforeSaved(before.trim() || null)
      setAfterSaved(after.trim() || null)
      setJustSaved(Boolean(before.trim() || after.trim()))
    } catch {
      setSaveError(`ما تمّ حفظ الإجابات. ${g(gender, 'جرّب', 'جرّبي')} كمان مرة.`)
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
        <header className="flex items-center gap-3">
          <div className="flex flex-1 flex-col gap-2">
            <Title>حديقتك وتقدّمك</Title>
            <Lede>خطوات صغيرة، من مكانك {g(gender, 'إنت', 'إنتِ')}.</Lede>
          </div>
          {keptSet.has(today) && <DayKept trigger={0} size={80} className="shrink-0" />}
        </header>

        <PreviewDateControl timezone={profile.timezone} />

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
          <SeedLoader label="عم نحمّل حديقتك" className="self-center py-8" />
        ) : error ? null : (
          <>
            {milestone && (
              <section className="rounded-card bg-gold-soft p-4" aria-label="إنجاز">
                <p className="text-base text-gold-strong">{milestone}</p>
                {profile.reward_text && (
                  <p className="mt-2 text-sm text-gold-strong">مكافأتك: {profile.reward_text}</p>
                )}
              </section>
            )}

            <section aria-labelledby="plants-title" className="flex flex-col gap-3">
              <h2 id="plants-title" className="text-title text-ink">نباتاتك</h2>
              {/* One bed: every habit grows side by side on the same soil. */}
              <ul className="flex flex-wrap items-end gap-x-2 gap-y-5 rounded-card bg-growth-soft px-3 pt-5 pb-4">
                {habits.map((habit) => {
                  const item = catalog.find((entry) => entry.id === habit.habitId)
                  if (!item) return null
                  const stage = gardenStage(habit.level, month)
                  return (
                    <li key={habit.habitId} className="flex w-[calc((100%-1rem)/3)] flex-col items-start gap-1">
                      <div className="sm-grow-in w-full max-w-28">
                        <div className="sm-sway">
                          <StagePlant stage={stage} tallest={tallest} />
                        </div>
                      </div>
                      <h3 className="text-base text-text">{item.name}</h3>
                      <p className="text-sm text-muted">{stageLabel(stage)}</p>
                    </li>
                  )
                })}
              </ul>
            </section>

            <section aria-labelledby="map-title" className="flex flex-col gap-3">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <h2 id="map-title" className="text-title text-ink">{shown < 90 ? 'أيامك بالرحلة' : 'آخر 90 يوم'}</h2>
                  <p className="text-sm text-muted">
                    <span className="num">{stats.totalKept}</span> يوم محفوظ
                    {stats.run >= 7 && <> · <span className="num">{stats.run}</span> يوم ورا بعض</>}
                  </p>
                </div>
                {milestoneReached(stats.run) && <Check aria-label="إنجاز مكتمل" className="size-5 text-gold-strong" />}
              </div>
              <div className="grid grid-cols-10 gap-1.5 p-1" role="img" aria-label={`${stats.totalKept} يومًا محفوظًا من ${shown} يومًا`}>
                {Array.from({ length: shown }, (_, index) => {
                  const day = addDays(today, -(shown - 1 - index))
                  const kept = keptSet.has(day)
                  return (
                    <span
                      key={day}
                      className={cn(
                        'aspect-square rounded-pill',
                        kept ? 'bg-growth' : 'border border-dashed border-muted/60',
                        day === today && 'ring-2 ring-ink ring-offset-2 ring-offset-paper',
                      )}
                    />
                  )
                })}
              </div>
              <p className="text-xs text-muted">كل نقطة بتعني يومًا، مو ترتيب ولا مقارنة.</p>
            </section>

            <section aria-labelledby="answers-title" className="flex flex-col gap-4 border-t border-line pt-6">
              <h2 id="answers-title" className="text-title text-ink">قبل وبعد الرحلة</h2>
              <label className="flex flex-col gap-2 text-sm text-muted">
                شو كنت بدك يتغيّر قبل هالرحلة؟
                <textarea
                  value={before}
                  onChange={(event) => { setBefore(event.target.value); setJustSaved(false) }}
                  maxLength={4000}
                  className="min-h-28 resize-y rounded-input border border-muted/70 bg-surface px-3 py-3 text-base text-text outline-none focus-visible:ring-2 focus-visible:ring-sky-strong"
                />
              </label>
              {askAfter && (
                <label className="flex flex-col gap-2 text-sm text-muted">
                  وشو اللي {g(gender, 'بتشوفه', 'بتشوفيه')} تغيّر فيك؟
                  <textarea
                    value={after}
                    onChange={(event) => { setAfter(event.target.value); setJustSaved(false) }}
                    maxLength={4000}
                    className="min-h-28 resize-y rounded-input border border-muted/70 bg-surface px-3 py-3 text-base text-text outline-none focus-visible:ring-2 focus-visible:ring-sky-strong"
                  />
                </label>
              )}
              {saveError ? (
                <ErrorNote>{saveError}</ErrorNote>
              ) : (justSaved || beforeSaved || afterSaved) && (
                <p className="text-sm text-muted" role="status">{justSaved ? 'انحفظت. ' : ''}إجابتك محفوظة لك وحدك.</p>
              )}
              <Button type="button" variant="outline" size="lg" onClick={() => void saveAnswers()} disabled={saving}>
                <Check aria-hidden />
                {saving ? 'عم نحفظ...' : saveError ? `${g(gender, 'جرّب', 'جرّبي')} كمان مرة` : g(gender, 'احفظ الإجابات', 'احفظي الإجابات')}
              </Button>
            </section>
          </>
        )}
      </div>
    </Screen>
  )
}
