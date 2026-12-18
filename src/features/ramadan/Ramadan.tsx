import { SeedLoader } from '@/components/motion'
import { ArrowRight, Check, RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ErrorNote, Lede, Screen, Title } from '@/components/screen'
import { Button } from '@/components/ui/button'
import {
  getKhatmaPlan,
  getLastTenNights,
  getLetterToSelf,
  saveKhatmaPlan,
  saveLastTenNight,
  type KhatmaPlan,
  type Gender,
} from '@/lib/data'
import { g } from '@/lib/gender'
import { addDays, localDay } from '@/lib/time'
import { isFirstRamadanNight, KHATMA_PAGES, khatmaPagesPerDay } from '@/lib/journey'
import { PreviewDateControl } from '@/components/preview-date-control'
import { previewDay } from '@/lib/preview-date'

export function Ramadan({
  userId,
  timezone,
  gender,
  onBack,
  onGarden,
}: {
  userId: string
  timezone: string
  gender: Gender
  onBack: () => void
  onGarden: () => void
}) {
  const today = localDay(timezone)
  const seasonDate = previewDay(timezone)
  const [plan, setPlan] = useState<KhatmaPlan | null>(null)
  const [currentPage, setCurrentPage] = useState(0)
  const [remainingDays, setRemainingDays] = useState(30)
  const [pagesPerDay, setPagesPerDay] = useState(21)
  const [targetDate, setTargetDate] = useState(addDays(today, 30))
  const [nights, setNights] = useState<number[]>([])
  const [letter, setLetter] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    void (async () => {
      setLoading(true)
      setError('')
      try {
        const [savedPlan, savedNights, letterBody] = await Promise.all([
          getKhatmaPlan(),
          getLastTenNights(),
          isFirstRamadanNight(seasonDate) ? getLetterToSelf() : Promise.resolve(null),
        ])
        if (!alive) return
        setPlan(savedPlan)
        setNights(savedNights)
        setLetter(letterBody)
        if (savedPlan) {
          setCurrentPage(savedPlan.currentPage)
          setPagesPerDay(savedPlan.pagesPerDay)
          setTargetDate(savedPlan.targetDate)
        } else {
          const initial = khatmaPagesPerDay(0, 30)
          setPagesPerDay(initial)
        }
      } catch {
        if (alive) setError(`ما قدرنا نجيب وضع رمضان. ${g(gender, 'جرّب', 'جرّبي')} كمان مرة.`)
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [today, seasonDate, gender])

  async function savePlan() {
    setSaving(true)
    setError('')
    try {
      await saveKhatmaPlan(userId, currentPage, pagesPerDay, targetDate)
      setPlan({ currentPage, pagesPerDay, targetDate })
    } catch {
      setError('ما قدرنا نحفظ مخطط الختمة.')
    } finally {
      setSaving(false)
    }
  }

  async function toggleNight(night: number) {
    const checked = !nights.includes(night)
    setSaving(true)
    setError('')
    try {
      await saveLastTenNight(userId, night, checked)
      setNights((current) => checked ? [...current, night].sort((a, b) => a - b) : current.filter((value) => value !== night))
    } catch {
      setError('ما قدرنا نحفظ متابعة الليلة.')
    } finally {
      setSaving(false)
    }
  }

  function updateRemainingDays(days: number) {
    const safe = Math.max(1, Math.min(30, days))
    setRemainingDays(safe)
    setPagesPerDay(khatmaPagesPerDay(currentPage, safe))
    setTargetDate(addDays(today, safe))
  }

  const progress = Math.min(100, Math.round((currentPage / KHATMA_PAGES) * 100))

  return (
    <Screen>
      <div className="flex flex-col gap-6 pt-4 pb-4">
        <button type="button" onClick={onBack} className="flex min-h-12 items-center gap-1.5 self-start rounded-input text-sm text-sky-strong outline-none focus-visible:ring-2 focus-visible:ring-sky-strong">
          <ArrowRight aria-hidden className="size-4" />
          رجوع لليوم
        </button>
        <header className="flex flex-col gap-2">
          <Title>رمضان</Title>
          <Lede>خطة صغيرة {g(gender, 'تكملها', 'تكمليها')} بهدوء، والعشر الأواخر بخطوة ثابتة.</Lede>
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
          <SeedLoader label="عم نحمّل وضع رمضان" className="self-center py-8" />
        ) : (
          <>
            {letter && (
              <article className="rounded-card border border-gold-soft bg-gold-soft p-4">
                <h2 className="text-title text-gold-strong">خطابك لنفسك</h2>
                <p className="mt-2 whitespace-pre-wrap text-base text-text">{letter}</p>
              </article>
            )}

            <section className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4" aria-labelledby="khatma-title">
              <h2 id="khatma-title" className="text-title text-ink">خطة الختمة</h2>
              <p className="text-sm text-muted">
                <span className="num">{currentPage}</span> من <span className="num">{KHATMA_PAGES}</span> صفحة
              </p>
              <div className="h-2 overflow-hidden rounded-pill bg-paper" role="progressbar" aria-label="تقدّم الختمة" aria-valuemin={0} aria-valuemax={KHATMA_PAGES} aria-valuenow={currentPage}>
                <div className="h-full rounded-pill bg-growth" style={{ width: `${progress}%` }} />
              </div>
              <label className="flex flex-col gap-2 text-sm text-muted">
                الصفحة الحالية
                <input
                  type="number"
                  min={0}
                  max={KHATMA_PAGES}
                  value={currentPage}
                  onChange={(event) => {
                    const value = Math.max(0, Math.min(KHATMA_PAGES, Number(event.target.value)))
                    setCurrentPage(value)
                    setPagesPerDay(khatmaPagesPerDay(value, remainingDays))
                  }}
                  className="min-h-12 rounded-input border border-line bg-paper px-3 text-base text-text outline-none focus-visible:ring-2 focus-visible:ring-sky-strong"
                />
              </label>
              <label className="flex flex-col gap-2 text-sm text-muted">
                عدد الأيام المتبقية
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={remainingDays}
                  onChange={(event) => updateRemainingDays(Number(event.target.value))}
                  className="min-h-12 rounded-input border border-line bg-paper px-3 text-base text-text outline-none focus-visible:ring-2 focus-visible:ring-sky-strong"
                />
              </label>
              <p className="text-base text-text">
                {g(gender, 'تحتاج', 'تحتاجين')} تقريبًا <span className="num">{pagesPerDay}</span> صفحة يوميًا.
              </p>
              <p className="text-sm text-muted">
                تاريخ هدفك: <span className="num">{targetDate}</span>
              </p>
              <Button type="button" size="lg" onClick={() => void savePlan()} disabled={saving}>
                <Check aria-hidden />
                {g(gender, 'احفظ', 'احفظي')} خطة الختمة
              </Button>
            </section>

            <section className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4" aria-labelledby="last-ten-title">
              <h2 id="last-ten-title" className="text-title text-ink">العشر الأواخر</h2>
              <div className="grid grid-cols-2 gap-2">
                {[21, 23, 25, 27, 29].map((night) => {
                  const checked = nights.includes(night)
                  return (
                    <Button
                      key={night}
                      type="button"
                      variant={checked ? 'default' : 'outline'}
                      size="lg"
                      aria-pressed={checked}
                      onClick={() => void toggleNight(night)}
                      disabled={saving}
                    >
                      ليلة <span className="num">{night}</span>
                    </Button>
                  )
                })}
              </div>
            </section>

            <section className="flex flex-col gap-3 rounded-card bg-growth-soft p-4">
              <h2 className="text-title text-ink">حديقتك مثمرة</h2>
              <p className="text-base text-text">العادات اللي زاد مستواها ظهرت مثمرة، والبذور الهادئة ما زالت مكانها.</p>
              <Button type="button" variant="outline" size="lg" onClick={onGarden}>{g(gender, 'شوف', 'شوفي')} حديقتي</Button>
            </section>

            {plan && (
              <p role="status" className="text-sm text-muted">خطة الختمة محفوظة لك وحدك.</p>
            )}
          </>
        )}
      </div>
    </Screen>
  )
}
