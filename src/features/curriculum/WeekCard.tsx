import { Check } from 'lucide-react'
import { ErrorNote } from '@/components/screen'
import { Button } from '@/components/ui/button'
import type { Gender } from '@/lib/data'
import { g } from '@/lib/gender'
import { useWeek } from './use-week'

const link = 'flex min-h-12 items-center self-start rounded-input text-sm text-sky-strong underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-sky-strong'

export function WeekCard({ userId, today, gender }: { userId: string; today: string; gender: Gender }) {
  const { state, failed, retry, toggle } = useWeek(userId, today)

  if (failed)
    return (
      <div className="flex flex-col gap-2">
        <ErrorNote>ما قدرنا نجيب محطة الأسبوع.</ErrorNote>
        <Button variant="outline" size="lg" onClick={retry}>نجرّب كمان مرة</Button>
      </div>
    )
  if (!state) return <div aria-busy="true" aria-label="عم نحمّل محطة الأسبوع" className="h-28 animate-pulse rounded-card bg-surface" />
  const { week, verses, done, pending } = state
  // No station before the start, after the last week, or while the week waits for review.
  if (!week) return null

  return (
    <section aria-labelledby="week-title" className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
      <header>
        <h2 id="week-title" className="text-title text-ink">محطة الأسبوع</h2>
        <p className="text-sm text-muted">
          سورة الكهف، الآيات <bdi className="num">{week.ayahFrom}–{week.ayahTo}</bdi>
        </p>
        <p className="text-base text-text">{week.theme}</p>
      </header>

      {verses.length > 0 && (
        <>
          <div tabIndex={0} role="region" aria-label="آيات الأسبوع" className="flex max-h-96 flex-col gap-3 overflow-y-auto rounded-input outline-none focus-visible:ring-2 focus-visible:ring-sky-strong">
            {verses.map((verse) => (
              <p key={verse.number} data-verse={verse.number} className="font-quote text-title leading-[2] text-ink">
                {verse.text}
                <span className="num ms-2 text-sm text-muted">{verse.number}</span>
              </p>
            ))}
          </div>
          <a href="https://tanzil.net/" target="_blank" rel="noreferrer" className={link}>النص من مشروع تنزيل</a>
        </>
      )}
      <a href={`https://quran.com/18/${week.ayahFrom}-${week.ayahTo}`} target="_blank" rel="noreferrer" className={link}>
        الآيات على&nbsp;<bdi>quran.com</bdi>
      </a>

      <figure className="flex flex-col gap-1">
        <blockquote className="font-quote text-title text-ink">«{week.hadithText}»</blockquote>
        <figcaption className="text-xs text-muted">{week.hadithRef}</figcaption>
      </figure>

      <div className="rounded-input bg-gold-soft p-3">
        <h3 className="text-sm text-muted">تحدّي الأسبوع</h3>
        <p className="text-base text-text">{g(gender, ...week.challengeRegular)}</p>
        <p className="text-sm text-muted">المتقدّم: {g(gender, ...week.challengeAdvanced)}</p>
      </div>
      <Button size="lg" variant={done ? 'default' : 'outline'} aria-pressed={done} onClick={() => void toggle()}>
        {done && <Check aria-hidden />}
        عملته
      </Button>
      {pending && <p role="status" className="text-sm text-muted">محفوظ على جهازك.</p>}
    </section>
  )
}
