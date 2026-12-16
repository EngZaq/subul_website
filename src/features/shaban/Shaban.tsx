import { ArrowRight, Check, RefreshCw } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { ErrorNote, Lede, Screen, Title } from '@/components/screen'
import { Button } from '@/components/ui/button'
import {
  contributeToGoal,
  getCollectiveGoal,
  getFajrAheadShare,
  getGroupRace,
  getPublicText,
  getQuranPosition,
  getQuranSurahs,
  getQuranVerses,
  saveQuranProgress,
  type CollectiveGoalView,
  type GroupRaceRow,
  type QuranSurah,
  type QuranVerse,
} from '@/lib/data'
import { addDays, localDay } from '@/lib/time'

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
  const [challenge, setChallenge] = useState('')
  const [dua, setDua] = useState('')
  const [surahs, setSurahs] = useState<QuranSurah[]>([])
  const [surahNumber, setSurahNumber] = useState(1)
  const [verses, setVerses] = useState<QuranVerse[]>([])
  const [position, setPosition] = useState(1)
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
        const [goalData, share, raceData, challengeText, duaText, surahData] = await Promise.all([
          getCollectiveGoal('khatma', today),
          getFajrAheadShare(today),
          getGroupRace(mondayOf(today)),
          getPublicText('shaban_challenge'),
          getPublicText('dua_for_member'),
          getQuranSurahs(),
        ])
        if (!alive) return
        setGoal(goalData)
        setFajrShare(share)
        setRace(raceData)
        setChallenge(challengeText?.[gender === 'male' ? 'm' : 'f'] ?? challengeText?.m ?? '')
        setDua(duaText?.[gender === 'male' ? 'm' : 'f'] ?? duaText?.m ?? '')
        setSurahs(surahData)
      } catch {
        if (alive) setError('ما قدرنا نجيب ميزات الشهر. جرّب كمان مرة.')
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [gender, today])

  useEffect(() => {
    let alive = true
    void (async () => {
      try {
        const [rows, saved] = await Promise.all([
          getQuranVerses(surahNumber),
          getQuranPosition(userId, surahNumber),
        ])
        if (!alive) return
        setVerses(rows)
        setPosition(saved)
      } catch {
        if (alive) setError('ما قدرنا نجيب نص السورة.')
      }
    })()
    return () => {
      alive = false
    }
  }, [surahNumber, userId])

  const selectedSurah = surahs.find((surah) => surah.number === surahNumber)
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

  async function markVerse() {
    if (!selectedSurah) return
    setSaving(true)
    setError('')
    try {
      const next = Math.min(selectedSurah.versesCount, position + 1)
      await saveQuranProgress(userId, today, surahNumber, next, selectedSurah.versesCount)
      setPosition(next)
    } catch {
      setError('ما قدرنا نحفظ تقدّم القراءة.')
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

        {error && (
          <div className="flex flex-col gap-3">
            <ErrorNote>{error}</ErrorNote>
            <Button variant="outline" size="lg" onClick={() => window.location.reload()}>
              <RefreshCw aria-hidden />
              جرّب كمان مرة
            </Button>
          </div>
        )}

        {loading ? (
          <div aria-busy="true" aria-label="عم نحمّل ميزات شعبان" className="flex flex-col gap-3">
            {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-card bg-surface" />)}
          </div>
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
                  صليت الفجر في وقتها، وقد سبقك عن <span className="num">{fajrShare}</span>% من اللي سجّلوا الفجر اليوم.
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

            {challenge && (
              <section className="rounded-card bg-gold-soft p-4">
                <h2 className="text-title text-ink">تحدّي الأسبوع</h2>
                <p className="text-base text-text">{challenge}</p>
              </section>
            )}

            {dua && (
              <section className="rounded-card border border-line bg-surface p-4">
                <h2 className="text-title text-ink">ولك بمثل</h2>
                <p className="text-base text-text">{dua}</p>
              </section>
            )}

            <section className="flex flex-col gap-3" aria-labelledby="quran-title">
              <h2 id="quran-title" className="text-title text-ink">القرآن</h2>
              <label className="flex flex-col gap-2 text-sm text-muted">
                السورة
                <select
                  value={surahNumber}
                  onChange={(event) => setSurahNumber(Number(event.target.value))}
                  className="min-h-12 rounded-input border border-line bg-surface px-3 text-base text-text outline-none focus-visible:ring-2 focus-visible:ring-sky-strong"
                >
                  {surahs.map((surah) => (
                    <option key={surah.number} value={surah.number}>{surah.number}. {surah.name}</option>
                  ))}
                </select>
              </label>
              {selectedSurah && (
                <article className="flex max-h-[34rem] flex-col gap-4 overflow-y-auto rounded-card border border-line bg-surface p-4">
                  {verses.map((verse) => (
                    <p
                      key={verse.verseNumber}
                      className={verse.verseNumber === position ? 'font-quote text-title leading-[2] text-ink' : 'font-quote text-title leading-[2] text-text'}
                    >
                      {verse.text}
                      <span className="num ms-2 text-sm text-muted">{verse.verseNumber}</span>
                    </p>
                  ))}
                </article>
              )}
              {selectedSurah && (
                <p className="text-sm text-muted">
                  تقدّمت عند الآية <span className="num">{position}</span> من <span className="num">{selectedSurah.versesCount}</span>.
                </p>
              )}
              <Button type="button" size="lg" onClick={() => void markVerse()} disabled={saving || !selectedSurah || position >= (selectedSurah?.versesCount ?? 0)}>
                <Check aria-hidden />
                سجل الآية التالية
              </Button>
              <p className="text-xs text-muted">
                النص من تنزيل Uthmani Project، منقولا حرفيا.
                {' '}
                <a href="https://tanzil.net/" target="_blank" rel="noreferrer" className="text-sky-strong underline">tanzil.net</a>
              </p>
            </section>
          </>
        )}
      </div>
    </Screen>
  )
}
