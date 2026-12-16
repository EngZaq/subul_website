import { SeedLoader } from '@/components/motion'
import { ChevronDown } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import type { Gender } from '@/lib/data'
import { g } from '@/lib/gender'
import { cn } from '@/lib/utils'
import { useWeek } from './use-week'

const EASE = [0.2, 0.8, 0.2, 1] as const
const link = 'flex min-h-12 items-center self-start rounded-input text-sm text-sky-strong underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-sky-strong'

/**
 * This week's station on Today (DESIGN.md Today item 6: the weekly challenge chip). The challenge and its
 * «عملته» mark are always in view; the verses and the hadith open one tap away, so the Amiri face is only
 * fetched when someone reads them.
 */
export function WeekCard({ userId, today, gender }: { userId: string; today: string; gender: Gender }) {
  const { state, failed, retry, toggle } = useWeek(userId, today)
  const [open, setOpen] = useState(false)
  const reduce = useReducedMotion()

  if (failed)
    return (
      <div role="alert" className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
        <p>ما قدرنا نجيب محطة الأسبوع.</p>
        <button type="button" onClick={retry} className={link}>نجرّب كمان مرة</button>
      </div>
    )
  if (!state) return <SeedLoader label="عم نحمّل محطة الأسبوع" className="self-center py-8" />
  const { week, verses, done, pending } = state
  // No station before the start, after the last week, or while the week waits for review.
  if (!week) return null

  return (
    <section aria-labelledby="week-title" className="flex flex-col gap-4">
      <header className="flex flex-col gap-1">
        <h2 id="week-title" className="font-display text-heading leading-[1.3] text-ink">محطة الأسبوع</h2>
        <p className="text-base text-text">{week.theme}</p>
        <p className="text-sm text-muted">
          سورة الكهف، الآيات <bdi className="num">{week.ayahFrom}–{week.ayahTo}</bdi>
        </p>
      </header>

      {/* Gold is for achievements only (DESIGN.md): the strip turns gold-soft once the challenge is done. */}
      <div data-done={done} className={cn('flex items-center gap-3 rounded-card border p-4 transition-colors duration-250',
        done ? 'border-transparent bg-gold-soft' : 'border-line bg-surface')}>
        <div className="flex flex-1 flex-col gap-0.5">
          <h3 className="text-sm text-muted">تحدّي الأسبوع</h3>
          <p className="text-base text-text">{g(gender, week.challengeRegular.m, week.challengeRegular.f)}</p>
          <p className="text-sm text-muted">المتقدّم: {g(gender, week.challengeAdvanced.m, week.challengeAdvanced.f)}</p>
        </div>
        <button type="button" aria-pressed={done} onClick={() => { navigator.vibrate?.(10); void toggle() }}
          className="flex min-h-12 shrink-0 flex-col items-center justify-center gap-1 rounded-input px-1 text-xs text-muted outline-none focus-visible:ring-2 focus-visible:ring-sky-strong">
          <span className={cn('flex size-9 items-center justify-center rounded-pill border-2 transition-colors duration-150',
            done ? 'border-growth bg-growth text-paper' : 'border-muted/80')}>
            {done && (
              <svg viewBox="0 0 24 24" className="size-5" aria-hidden fill="none">
                <motion.path d="M5 12.5 L10 17 L19 7.5" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round"
                  initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.15, ease: EASE }} />
              </svg>
            )}
          </span>
          عملته
        </button>
      </div>
      {pending && <p role="status" className="-mt-2 text-sm text-muted">محفوظ على جهازك.</p>}

      <div className="flex flex-col">
        <button type="button" aria-expanded={open} aria-controls="week-reading" onClick={() => setOpen(!open)}
          className="flex min-h-12 items-center justify-between gap-3 border-y border-line text-start text-base text-text outline-none focus-visible:ring-2 focus-visible:ring-sky-strong">
          آيات الأسبوع والحديث
          <ChevronDown aria-hidden className={cn('size-4 text-muted transition-transform duration-250', open && 'rotate-180')} />
        </button>
        {open && (
          <motion.div id="week-reading" initial={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: EASE }} className="flex flex-col gap-4 pt-4">
            {verses.length > 0 && (
              <div role="region" aria-label="آيات الأسبوع" className="flex flex-col gap-3">
                {verses.map((verse) => (
                  <p key={verse.number} data-verse={verse.number} className="font-quote text-title leading-[2] text-ink">
                    {verse.text}
                    <span className="num ms-2 text-sm text-muted">{verse.number}</span>
                  </p>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-x-5">
              {verses.length > 0 && <a href="https://tanzil.net/" target="_blank" rel="noreferrer" className={link}>النص من مشروع تنزيل</a>}
              <a href={`https://quran.com/18/${week.ayahFrom}-${week.ayahTo}`} target="_blank" rel="noreferrer" className={link}>
                الآيات على&nbsp;<bdi>quran.com</bdi>
              </a>
            </div>
            <figure className="flex flex-col gap-1 border-t border-line pt-4">
              <blockquote className="font-quote text-title text-ink">«{week.hadithText}»</blockquote>
              <figcaption className="text-xs text-muted">{week.hadithRef}</figcaption>
            </figure>
          </motion.div>
        )}
      </div>
    </section>
  )
}
