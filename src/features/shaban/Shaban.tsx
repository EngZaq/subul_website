import { SeedLoader } from '@/components/motion'
import { ArrowRight, Check, RefreshCw } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { ErrorNote, Lede, Screen, Title } from '@/components/screen'
import { Button } from '@/components/ui/button'
import {
  contributeToGoal,
  getCollectiveGoal,
  getCurriculumWeek,
  getFajrAheadShare,
  getGroupRace,
  getPublicText,
  type CollectiveGoalView,
  type CurriculumWeek,
  type GroupRaceRow,
} from '@/lib/data'
import { g } from '@/lib/gender'
import { addDays, localDay } from '@/lib/time'
import { PreviewDateControl } from '@/components/preview-date-control'

function mondayOf(day: string): string {
  const date = new Date(`${day}T00:00:00Z`)
  return addDays(day, -((date.getUTCDay() + 6) % 7))
}

export function Shaban({
  userId,
  timezone,
  gender,
  onBack,
}: {
  userId: string
  timezone: string
  gender: 'male' | 'female'
  onBack: () => void
}) {
  const today = localDay(timezone)
  const [goal, setGoal] = useState<CollectiveGoalView | null>(null)
  const [fajrShare, setFajrShare] = useState<number | null>(null)
  const [race, setRace] = useState<GroupRaceRow[]>([])
  const [week, setWeek] = useState<CurriculumWeek | null>(null)
  const [dua, setDua] = useState('')
  const [contribution, setContribution] = useState(1)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    void (async () => {
      setLoading(true)
      setError('')
      try {
        const [goalData, share, raceData, thisWeek, duaText] = await Promise.all([
          getCollectiveGoal('khatma', today),
          getFajrAheadShare(today),
          getGroupRace(mondayOf(today)),
          getCurriculumWeek(today),
          getPublicText('dua_for_member'),
        ])
        if (!alive) return
        setGoal(goalData)
        setFajrShare(share)
        setRace(raceData)
        setWeek(thisWeek)
        setDua(duaText?.[gender === 'male' ? 'm' : 'f'] ?? duaText?.m ?? '')
      } catch {
        if (alive) setError(`ما قدرنا نجيب ميزات الشهر. ${g(gender, 'جرّب', 'جرّبي')} كمان مرة.`)
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [gender, today])

  const goalPercent = useMemo(
    () => goal?.target ? Math.min(100, Math.round((goal.total / goal.target) * 100)) : 0,
    [goal],
  )

  async function contribute() {
    if (!goal) return
    setSaving(true)
    setError('')
    try {
      const amount = Math.min(goal.dailyCap - goal.contributedToday, Math.max(1, contribution))
      if (amount <= 0) throw new Error('daily cap reached')
      await contributeToGoal(userId, goal.id, today, goal.contributedToday + amount)
      setGoal({ ...goal, contributedToday: goal.contributedToday + amount, total: goal.total + amount })
    } catch {
      setError('وصلت للحد اليومي أو ما قدرنا نحفظ المساهمة.')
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
          <Title>شعبان</Title>
          <Lede>نحافظ ونكبر بثبات، مع غيرنا بدون مقارنة بالأسماء.</Lede>
        </header>

        <PreviewDateControl timezone={timezone} />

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
          <SeedLoader label="عم نحمّل ميزات شعبان" className="self-center py-8" />
        ) : (
          <>
            {goal && (
              <section className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4" aria-labelledby="goal-title">
                <h2 id="goal-title" className="text-title text-ink">{goal.title}</h2>
                <p className="text-sm text-muted">
                  <span className="num">{goal.total}</span> من <span className="num">{goal.target}</span> {goal.unit}
                </p>
                <div className="h-2 overflow-hidden rounded-pill bg-paper" role="progressbar" aria-label="تقدّم الهدف الجماعي" aria-valuemin={0} aria-valuemax={goal.target} aria-valuenow={goal.total}>
                  <div className="h-full rounded-pill bg-growth" style={{ width: `${goalPercent}%` }} />
                </div>
                <div className="flex items-end gap-2">
                  <label className="flex flex-1 flex-col gap-2 text-sm text-muted">
                    مساهمتك اليوم
                    <input
                      type="number"
                      min={1}
                      max={Math.max(1, goal.dailyCap - goal.contributedToday)}
                      value={contribution}
                      onChange={(event) => setContribution(Math.max(1, Number(event.target.value)))}
                      className="min-h-12 rounded-input border border-line bg-paper px-3 text-base text-text outline-none focus-visible:ring-2 focus-visible:ring-sky-strong"
                    />
                  </label>
                  <Button type="button" size="lg" onClick={() => void contribute()} disabled={saving || goal.contributedToday >= goal.dailyCap}>
                    <Check aria-hidden />
                    أساهم
                  </Button>
                </div>
              </section>
            )}

            {fajrShare !== null && (
              <section className="rounded-card bg-growth-soft p-4">
                <h2 className="text-title text-ink">سبق المفرّدون</h2>
                <p className="text-base text-text">
                  {g(gender, 'صلّيت', 'صلّيتِ')} الفجر بوقتها، و{g(gender, 'سبقت', 'سبقتِ')} <span className="num">{fajrShare}</span>% من اللي سجّلوا الفجر اليوم.
                </p>
              </section>
            )}

            {race.length > 0 && (
              <section className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4" aria-labelledby="race-title">
                <h2 id="race-title" className="text-title text-ink">سباق مجموعاتك</h2>
                <ol className="flex flex-col divide-y divide-line">
                  {race.map((row) => (
                    <li key={row.groupId} className="flex min-h-12 items-center justify-between gap-3 py-2">
                      <span className={row.isMine ? 'text-base text-ink' : 'text-base text-text'}>{row.groupName}</span>
                      <span className="num text-sm text-muted">{row.keptShare}%</span>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {week && (
              <section className="rounded-card bg-gold-soft p-4">
                <h2 className="text-title text-ink">تحدّي الأسبوع</h2>
                <p className="text-base text-text">{g(gender, week.challengeRegular.m, week.challengeRegular.f)}</p>
                <p className="text-sm text-muted">المتقدّم: {g(gender, week.challengeAdvanced.m, week.challengeAdvanced.f)}</p>
              </section>
            )}

            {dua && (
              <section className="rounded-card border border-line bg-surface p-4">
                <h2 className="text-title text-ink">ولك بمثل</h2>
                <p className="text-base text-text">{dua}</p>
              </section>
            )}

          </>
        )}
      </div>
    </Screen>
  )
}
