import { ArrowRight } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { ErrorNote, Lede, Screen, Title } from '@/components/screen'
import { Button } from '@/components/ui/button'
import type { Gender, StumbleTopic } from '@/lib/data'
import { g } from '@/lib/gender'
import { cn } from '@/lib/utils'
import { useStumbleMessages } from './use-stumble'

/** The plan's names for each situation (labels, not religious text). */
const TOPIC_TITLE: Record<StumbleTopic, string> = {
  fatigue: 'الفتور',
  guilt: 'الشعور بالذنب',
  quran_break: 'الانقطاع عن القرآن',
  fajr: 'صعوبة الفجر',
  return: 'الرجوع بعد غياب',
  after_ramadan: 'ما بعد رمضان',
}

/**
 * «إذا تعثّرت»: every approved message, the matching one first when the page opened by itself
 * («اليوم صعب», or coming back after days away). Unapproved messages never show.
 */
export function Stumble({ gender, first, onBack }: { gender: Gender; first: StumbleTopic | null; onBack: () => void }) {
  const { messages, failed, retry } = useStumbleMessages()
  const heading = useRef<HTMLSpanElement>(null)
  useEffect(() => heading.current?.focus(), [])

  const ordered = messages && first
    ? [...messages.filter((m) => m.topic === first), ...messages.filter((m) => m.topic !== first)]
    : messages

  return (
    <Screen
      top={
        <div className="flex h-12 items-center">
          <Button variant="ghost" size="sm" onClick={onBack} className="-ms-3 text-sky-strong">
            <ArrowRight aria-hidden />
            رجوع
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-6 pt-4 pb-8">
        <div className="flex flex-col gap-2">
          <Title>
            <span ref={heading} tabIndex={-1} className="outline-none">إذا تعثّرت</span>
          </Title>
          <Lede>كلنا بنتعثّر. هون كلمة قصيرة لكل حالة، وخطوة وحدة صغيرة.</Lede>
        </div>

        {failed ? (
          <div className="flex flex-col gap-2">
            <ErrorNote>ما قدرنا نجيب الرسائل. يبدو النت مقطوع.</ErrorNote>
            <Button variant="outline" size="lg" onClick={retry}>نجرّب كمان مرة</Button>
          </div>
        ) : !ordered ? (
          <div aria-busy="true" aria-label="عم نحمّل الرسائل" className="flex flex-col gap-3">
            {[0, 1, 2].map((i) => <div key={i} className="h-32 animate-pulse rounded-card bg-surface" />)}
          </div>
        ) : ordered.length === 0 ? (
          <p className="text-base text-muted">الرسائل لسا عم تتجهّز، وبتوصل قريب.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {ordered.map((message) => (
              <li key={message.topic}>
                <article
                  aria-labelledby={`stumble-${message.topic}`}
                  data-topic={message.topic}
                  className={cn(
                    'flex flex-col gap-2 rounded-card border p-4',
                    message.topic === first ? 'border-growth/40 bg-growth-soft' : 'border-line bg-surface',
                  )}
                >
                  <h2 id={`stumble-${message.topic}`} className="text-sm text-muted">{TOPIC_TITLE[message.topic]}</h2>
                  <p className="text-base leading-[1.9] whitespace-pre-line text-pretty text-text">
                    {g(gender, message.m, message.f)}
                  </p>
                </article>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Screen>
  )
}
