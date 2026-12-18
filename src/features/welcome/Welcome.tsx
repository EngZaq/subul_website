import { Clock, HeartHandshake, LockKeyhole, Sprout } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { PATHS, linkTo } from '@/app/router'
import { RamadanCountdown } from '@/components/ramadan-countdown'
import { Button } from '@/components/ui/button'
import { SubulTree } from '@/features/tree/SubulTree'
import { WardBanner } from '@/features/wards/WardBanner'
import { getPublicText, type PublicText } from '@/lib/data'
import { daysToRamadan, monthOf } from '@/lib/journey'
import { previewDay } from '@/lib/preview-date'
import { deviceTimeZone } from '@/lib/time'
import { cn } from '@/lib/utils'
import { STATIONS } from './copy'
import { Plant } from './plant'

/**
 * The public welcome page at / (signed out, in a browser). A stranger from an Instagram link should know
 * in ten seconds what this is and want to start. Copy is the team's, verbatim; the principle hadith comes
 * from public_texts and only once approved (otherwise that block is simply left out).
 * Mobile first; from lg the sections widen and the riding plant moves into the side gutter, off the text.
 */

const CARDS = [
  { icon: Clock, title: 'يومك بدقيقة', line: 'صلواتك وعاداتك بكبسة، حتى بدون نت.' },
  { icon: Sprout, title: 'تشوف حالك وإنت بتكبر', line: 'مراجعتك الأسبوعية بتوريك وين كنت ووين صرت.' },
  { icon: HeartHandshake, title: 'قصص سورة الكهف بحياتك', line: 'أربع قصص، 11 أسبوع، وكل أسبوع تحدّي صغير بيخليك تشوف حالك فيها.' },
  { icon: LockKeyhole, title: 'خصوصيتك محفوظة', line: 'تفاصيل صلواتك ويومياتك إلك إنت.' },
] as const

function StartButton() {
  return (
    <Button asChild size="lg" className="w-full max-w-sm">
      <a {...linkTo(PATHS.start)}>ابدأ رحلتك</a>
    </Button>
  )
}

function Section({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <section aria-labelledby={label} className={cn('mx-auto w-full max-w-2xl px-4 py-14 lg:py-20', className)}>
      {children}
    </section>
  )
}

function SectionTitle({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="text-center font-display text-display text-balance text-ink">
      {children}
    </h2>
  )
}

export function Welcome() {
  const today = previewDay(deviceTimeZone())
  const countdownDays = daysToRamadan(today)
  const month = monthOf(today)
  const [principle, setPrinciple] = useState<PublicText | null>(null)

  useEffect(() => {
    let alive = true
    getPublicText('welcome_principle').then(
      (t) => alive && setPrinciple(t),
      () => {}, // offline or unreachable: the block stays out, the page still reads well
    )
    return () => {
      alive = false
    }
  }, [])

  return (
    <div className="bg-paper text-text">
      <main className="relative flex flex-col">
        {/* Hero: leaves room at the bottom for the plant's soil on phones. The quote stays below the fold: Amiri is
            not subset yet (431 KB), and on the first screen it becomes the LCP (Lighthouse 90 instead of 96+). */}
        <section className="mx-auto flex min-h-[calc(100dvh-6rem)] w-full max-w-xl flex-col items-center px-4 pt-[max(env(safe-area-inset-top),3.5rem)] text-center lg:min-h-[85dvh] lg:justify-center">
          <div className="flex flex-1 flex-col items-center justify-center gap-5 lg:flex-none">
            <div className="flex flex-col items-center gap-1">
              <h1 className="font-display text-day text-ink">سُبُل</h1>
              <p className="font-display text-display text-ink">رحلة رمضان</p>
            </div>
            <p className="max-w-xs text-title text-pretty text-text">ما تستنّى رمضان لتتغيّر. ابدأ من هلّأ، شوي شوي.</p>
            <RamadanCountdown days={countdownDays} className="flex items-baseline gap-2 rounded-pill border border-line bg-surface px-5 py-2" />
          </div>
          <div className="flex w-full flex-col items-center gap-1 pt-8 pb-6 lg:pt-10">
            <StartButton />
            <a {...linkTo(PATHS.start)} className="flex min-h-12 items-center px-4 text-base text-sky-strong underline-offset-4 hover:underline focus-visible:rounded-input focus-visible:ring-2 focus-visible:ring-sky-strong focus-visible:outline-none">
              عندي حساب
            </a>
          </div>
        </section>

        <div className="mx-auto w-full max-w-xl px-4 py-4">
          <SubulTree compact />
        </div>

        <div className="mx-auto w-full max-w-xl px-4">
          <WardBanner />
        </div>

        {/* The principle */}
        <Section className="flex flex-col items-center gap-6 text-center">
          {principle && (
            <figure className="flex w-full max-w-md flex-col gap-3 rounded-card border border-line bg-surface px-5 py-6">
              <blockquote className="font-quote text-heading leading-[1.8] text-ink">{principle.m}</blockquote>
              {principle.source && <figcaption className="text-sm text-muted">{principle.source}</figcaption>}
            </figure>
          )}
          <p className="max-w-sm text-base text-pretty text-text">
            دقيقة كل يوم أحسن من ساعة مرة بالشهر. حياتك بدها سقاية يومية، مش فيضان.
          </p>
        </Section>

        {/* The journey */}
        <Section label="journey-title" className="flex flex-col gap-8">
          <SectionTitle id="journey-title">وين بتبلش، ووين بتوصل</SectionTitle>
          <ol className="mx-auto flex w-full max-w-md flex-col">
            {STATIONS.map((s, i) => {
              const here = s.month === month
              const last = i === STATIONS.length - 1
              return (
                <li key={s.month} aria-current={here ? 'step' : undefined} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span
                      className={cn(
                        'num flex size-9 shrink-0 items-center justify-center rounded-pill border-2 border-ink text-sm',
                        here ? 'bg-ink text-paper' : 'text-ink',
                      )}
                    >
                      {i + 1}
                    </span>
                    {!last && <span className="mt-1.5 w-0.5 flex-1 bg-line" />}
                  </div>
                  <div className={cn('flex flex-col gap-1 pt-0.5', !last && 'pb-7')}>
                    {here && <span className="text-sm text-growth">أنت هنا</span>}
                    <h3 className="font-display text-heading text-ink">
                      {s.name} <span className="font-sans text-muted">·</span> {s.title}
                    </h3>
                    <p className="text-base text-pretty text-muted">{s.line}</p>
                  </div>
                </li>
              )
            })}
          </ol>
        </Section>

        {/* What it gives you */}
        <Section label="gives-title" className="flex flex-col gap-8 lg:max-w-3xl">
          <SectionTitle id="gives-title">شو بيعطيك الموقع</SectionTitle>
          {/* One list, hairline-divided: what you get, not a grid of tiles. */}
          <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface px-5 md:grid md:grid-cols-2 md:gap-x-10 md:divide-y-0">
            {CARDS.map(({ icon: Icon, title, line }) => (
              <li key={title} className="flex items-start gap-4 py-5 md:border-b md:border-line md:[&:nth-last-child(-n+2)]:border-b-0">
                <Icon aria-hidden className="mt-1 size-6 shrink-0 text-ink" strokeWidth={1.8} />
                <div className="flex flex-col gap-1">
                  <h3 className="text-title text-ink">{title}</h3>
                  <p className="text-base text-pretty text-muted">{line}</p>
                </div>
              </li>
            ))}
          </ul>
        </Section>

        {/* A hard day */}
        <div className="border-y border-line bg-surface">
          <Section label="hard-title" className="flex flex-col items-center gap-3 text-center">
            <h2 id="hard-title" className="font-display text-display text-ink">
              يوم صعب؟ عادي.
            </h2>
            <p className="max-w-xs text-base text-pretty text-text">اللي زرعته ما بيروح، والعدّاد ما بيرجع صفر.</p>
          </Section>
        </div>

        {/* Closing */}
        <Section label="closing-title" className="flex flex-col items-center gap-6 pt-6 pb-10 text-center max-lg:order-last lg:pt-20">
          <h2 id="closing-title" className="font-display text-display text-ink">
            ازرعها اليوم
          </h2>
          <StartButton />
          <footer className="flex flex-col items-center gap-1 pt-6 text-sm text-muted">
            <p>من فريق سُبُل</p>
            <a {...linkTo(PATHS.privacy)} className="flex min-h-12 items-center px-3 text-sky-strong underline-offset-4 hover:underline focus-visible:rounded-input focus-visible:ring-2 focus-visible:ring-sky-strong focus-visible:outline-none">
              الخصوصية
            </a>
          </footer>
        </Section>

        {/*
          The one plant. Phones: it rides at the bottom of the screen (sticky) and, ordered before the closing,
          comes to rest fruiting above «ازرعها اليوم». lg+: zero height, centred in the side gutter beside the
          widest (48rem) section, never over text, and it comes to rest beside the closing at the page's end.
        */}
        <div className="pointer-events-none sticky bottom-0 z-10 flex justify-center bg-linear-to-t from-paper from-40% to-transparent pt-1 lg:h-0 lg:bg-none lg:pt-0">
          <Plant className="h-20 w-auto lg:absolute lg:bottom-12 lg:end-[calc((100vw-48rem)/4-3rem)] lg:h-auto lg:w-24 xl:end-[calc((100vw-48rem)/4-4.5rem)] xl:w-36" />
        </div>
      </main>
    </div>
  )
}
