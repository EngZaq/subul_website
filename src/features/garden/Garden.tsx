import { ArrowRight, Check, RefreshCw } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { ErrorNote, Lede, Screen, Title } from '@/components/screen'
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
import { addDays, localDay } from '@/lib/time'
import { gardenStage, keptStats, milestoneReached, monthOf, type Stage } from '@/lib/journey'

const EASE = [0.2, 0.8, 0.2, 1] as const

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
  const from = addDays(today, -89)
  const [keptDays, setKeptDays] = useState<string[]>([])
  const [before, setBefore] = useState('')
  const [after, setAfter] = useState('')
  const [beforeSaved, setBeforeSaved] = useState<string | null>(null)
  const [afterSaved, setAfterSaved] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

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
  const month = monthOf(today)
  const milestone = milestoneReached(stats.run) ? milestoneCopy(stats.run) : null
  const keptSet = useMemo(() => new Set(keptDays), [keptDays])

  async function saveAnswers() {
    setSaving(true)
    setError('')
    try {
      if (before.trim()) await saveReflectionAnswer(userId, 'before', before)
      if (after.trim()) await saveReflectionAnswer(userId, 'after', after)
      setBeforeSaved(before.trim() || null)
      setAfterSaved(after.trim() || null)
    } catch {
      setError(`ما تمّ حفظ الإجابات. ${g(gender, 'جرّب', 'جرّبي')} كمان مرة.`)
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
          <Title>حديقتك وتقدّمك</Title>
          <Lede>خطوات صغيرة، من مكانك {g(gender, 'إنت', 'إنتِ')}.</Lede>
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
          <div aria-busy="true" aria-label="عم نحمّل حديقتك" className="flex flex-col gap-3">
            {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-card bg-surface" />)}
          </div>
        ) : (
          <>
            {milestone && (
              <section className="rounded-card border border-gold-soft bg-gold-soft p-4" aria-label="إنجاز">
                <p className="text-base text-gold-strong">{milestone}</p>
                {profile.reward_text && (
                  <p className="mt-2 text-sm text-gold-strong">مكافأتك: {profile.reward_text}</p>
                )}
              </section>
            )}

            <section aria-labelledby="plants-title" className="flex flex-col gap-3">
              <h2 id="plants-title" className="text-title text-ink">نباتاتك</h2>
              <div className="grid grid-cols-2 gap-3">
                {habits.map((habit) => {
                  const item = catalog.find((entry) => entry.id === habit.habitId)
                  if (!item) return null
                  const stage = gardenStage(habit.level, month)
                  return (
                    <article key={habit.habitId} className="flex min-h-44 flex-col items-center justify-between rounded-card border border-line bg-surface p-3 text-center">
                      <Plant stage={stage} />
                      <div>
                        <h3 className="text-base text-text">{item.name}</h3>
                        <p className="text-sm text-muted">{stageLabel(stage)}</p>
                      </div>
                    </article>
                  )
                })}
              </div>
            </section>

            <section aria-labelledby="map-title" className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <h2 id="map-title" className="text-title text-ink">آخر 90 يوم</h2>
                  <p className="text-sm text-muted">
                    <span className="num">{stats.totalKept}</span> يوم محفوظ · سلسلة <span className="num">{stats.run}</span> يوم
                  </p>
                </div>
                {milestoneReached(stats.run) && <Check aria-label="إنجاز مكتمل" className="size-5 text-gold-strong" />}
              </div>
              <div className="grid grid-cols-10 gap-1.5" role="img" aria-label={`${stats.totalKept} يومًا محفوظًا من آخر 90 يومًا`}>
                {Array.from({ length: 90 }, (_, index) => {
                  const day = addDays(today, -(89 - index))
                  const kept = keptSet.has(day)
                  return (
                    <span
                      key={day}
                      className={kept ? 'aspect-square rounded-pill bg-growth' : 'aspect-square rounded-pill border border-dashed border-line'}
                      aria-label={kept ? `${day}: محفوظ` : `${day}: غير مكتمل`}
                    />
                  )
                })}
              </div>
              <p className="text-xs text-muted">كل نقطة بتعني يومًا، مو ترتيب ولا مقارنة.</p>
            </section>

            <section aria-labelledby="answers-title" className="flex flex-col gap-4">
              <h2 id="answers-title" className="text-title text-ink">قبل وبعد الرحلة</h2>
              <label className="flex flex-col gap-2 text-sm text-muted">
                شو كنت بدك يتغيّر قبل هالرحلة؟
                <textarea
                  value={before}
                  onChange={(event) => setBefore(event.target.value)}
                  maxLength={4000}
                  className="min-h-28 resize-y rounded-input border border-line bg-surface px-3 py-3 text-base text-text outline-none focus-visible:ring-2 focus-visible:ring-sky-strong"
                />
              </label>
              <label className="flex flex-col gap-2 text-sm text-muted">
                وشو اللي {g(gender, 'بتشوفه', 'بتشوفيه')} تغيّر فيك؟
                <textarea
                  value={after}
                  onChange={(event) => setAfter(event.target.value)}
                  maxLength={4000}
                  className="min-h-28 resize-y rounded-input border border-line bg-surface px-3 py-3 text-base text-text outline-none focus-visible:ring-2 focus-visible:ring-sky-strong"
                />
              </label>
              {(beforeSaved || afterSaved) && (
                <p className="text-sm text-muted" role="status">إجابتك محفوظة لك وحدك.</p>
              )}
              <Button type="button" size="lg" onClick={() => void saveAnswers()} disabled={saving}>
                <Check aria-hidden />
                {saving ? 'عم نحفظ...' : g(gender, 'احفظ الإجابات', 'احفظي الإجابات')}
              </Button>
            </section>
          </>
        )}
      </div>
    </Screen>
  )
}

function Plant({ stage }: { stage: Stage }) {
  const reduce = useReducedMotion()
  const fruit = stage === 'fruiting'
  const size = stage === 'seed' ? 0.72 : stage === 'sprout' ? 0.82 : stage === 'sapling' ? 0.92 : 1
  return (
    <svg viewBox="0 0 120 120" className="size-24" aria-label={stageLabel(stage)} role="img">
      <ellipse cx="60" cy="106" rx="38" ry="6" fill="var(--line)" opacity="0.7" />
      <path d="M60 104V44" fill="none" stroke="var(--growth)" strokeWidth="5" strokeLinecap="round" />
      {stage !== 'seed' && (
        <>
          <motion.path d="M60 78C42 76 32 64 34 54C48 52 60 62 60 78Z" fill="var(--growth)" opacity="0.72"
            initial={reduce ? false : { scale: 0 }} animate={{ scale: size }} transition={{ duration: 0.25, ease: EASE }}
            style={{ transformOrigin: '60px 78px' }} />
          <motion.path d="M60 62C78 60 88 48 86 38C72 36 60 46 60 62Z" fill="var(--growth)"
            initial={reduce ? false : { scale: 0 }} animate={{ scale: size }} transition={{ duration: 0.25, ease: EASE }}
            style={{ transformOrigin: '60px 62px' }} />
        </>
      )}
      {fruit && (
        <>
          <circle cx="42" cy="48" r="7" fill="var(--gold)" />
          <circle cx="78" cy="34" r="7" fill="var(--gold)" />
        </>
      )}
      {stage === 'seed' && <ellipse cx="60" cy="78" rx="9" ry="12" fill="var(--muted)" opacity="0.55" />}
    </svg>
  )
}
