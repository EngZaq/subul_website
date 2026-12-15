import { MessageCircle, RefreshCw, WifiOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ErrorNote, Lede, Screen, Title } from '@/components/screen'
import { Button } from '@/components/ui/button'
import { useOnline } from '@/hooks/use-online'
import { getMentorGroup, type MentorMember } from '@/lib/data'

export type MentorStatus = 'green' | 'amber' | 'red'

export function mentorStatus(daysSinceLog: number): MentorStatus {
  if (daysSinceLog >= 4) return 'red'
  if (daysSinceLog >= 2) return 'amber'
  return 'green'
}

function whatsappUrl(member: MentorMember): string | null {
  if (!member.whatsapp) return null
  const digits = member.whatsapp.replace(/\D/g, '')
  if (!digits) return null
  const text = encodeURIComponent(
    `سلام ${member.displayName}، كيفك؟ لاحظت إنك ما سجّلت آخر كم يوم. بنلتقي هون لو احتجت كلمة حلوة أو ماشي الحال؟`,
  )
  return `https://wa.me/${digits}?text=${text}`
}

export function Mentor() {
  const online = useOnline()
  const [members, setMembers] = useState<MentorMember[] | null>(null)
  const [error, setError] = useState(false)

  async function load() {
    setError(false)
    setMembers(null)
    try {
      setMembers(await getMentorGroup())
    } catch {
      setError(true)
      setMembers([])
    }
  }

  useEffect(() => {
    let alive = true
    void getMentorGroup().then(
      (rows) => alive && setMembers(rows),
      () => {
        if (alive) {
          setError(true)
          setMembers([])
        }
      },
    )
    return () => {
      alive = false
    }
  }, [])

  return (
    <Screen>
      <div className="flex flex-col gap-6 pt-4 pb-8">
        <header className="flex flex-col gap-2">
          <Title>أعضاء مجموعتك</Title>
          <Lede>ملخص يومي فقط، مرتب حسب آخر تسجيل.</Lede>
        </header>

        {!online && (
          <p role="status" className="flex items-center gap-2 rounded-card border border-dashed border-line bg-surface p-4 text-sm text-muted">
            <WifiOff aria-hidden className="size-4 shrink-0" />
            النسخة الموجودة بتحتاج نت للتحديث.
          </p>
        )}

        {error && (
          <div className="flex flex-col gap-3">
            <ErrorNote>ما قدرنا نجيب ملخص المجموعة. جرّب كمان مرة.</ErrorNote>
            <Button size="lg" onClick={() => void load()}>
              <RefreshCw aria-hidden />
              جرّب كمان مرة
            </Button>
          </div>
        )}

        {members === null && (
          <div aria-busy="true" aria-label="عم نحمّل المجموعة" className="flex flex-col gap-2">
            {[0, 1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-card bg-surface" />)}
          </div>
        )}

        {members?.length === 0 && !error && (
          <p className="rounded-card border border-dashed border-line bg-surface p-5 text-base text-muted">
            مجموعتك ما إلها أعضاء مسجلين هلّا.
          </p>
        )}

        {members && members.length > 0 && (
          <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface px-4">
            {members.map((member) => {
              const status = mentorStatus(member.daysSinceLog)
              const wa = whatsappUrl(member)
              return (
                <li key={member.userId} className="flex items-start gap-3 py-4">
                  <span
                    role="img"
                    aria-label={status === 'red' ? 'غائب 4 أيام أو أكثر' : status === 'amber' ? 'غائب 2 إلى 3 أيام' : 'نشط مؤخراً'}
                    className={
                      status === 'red'
                        ? 'mt-2 size-2.5 shrink-0 rounded-pill bg-danger'
                        : status === 'amber'
                          ? 'mt-2 size-2.5 shrink-0 rounded-pill bg-gold'
                          : 'mt-2 size-2.5 shrink-0 rounded-pill bg-growth'
                    }
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex flex-col">
                      <p className="text-base text-text">{member.displayName}</p>
                      <p className="text-sm text-muted">
                        {member.lastLogDay
                          ? `آخر تسجيل قبل ${member.daysSinceLog} يوم`
                          : 'لسا ما سجّل'}
                        {' · '}
                        <span className="num">{member.daysLoggedLast14}</span> أيام خلال الأسبوعين
                      </p>
                    </div>
                    {member.activeHabits.length > 0 && (
                      <ul className="flex flex-wrap gap-1.5">
                        {member.activeHabits.map((habit) => (
                          <li key={habit.habit} className="rounded-pill bg-growth-soft px-3 py-1 text-xs text-growth">
                            {habit.habit} <span className="num">· {habit.level}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {wa && (
                      <a
                        href={wa}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex min-h-12 items-center justify-center gap-2 rounded-input border border-line px-4 text-sm text-sky-strong outline-none focus-visible:ring-2 focus-visible:ring-sky-strong"
                      >
                        <MessageCircle aria-hidden className="size-4" />
                        راسله
                      </a>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Screen>
  )
}
