import { useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent } from 'react'
import { linkTo, navigate, PATHS, wardPath } from '@/app/router'
import { SeedLoader } from '@/components/motion'
import { ErrorNote, Lede, Screen, Title } from '@/components/screen'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/input'
import {
  completeWard,
  getLatestPublishedWard,
  getMyWardContext,
  getPublishedWard,
  getWardStats,
  type MyWardContext,
  type Profile,
  type Ward,
  type WardStats,
} from '@/lib/data'
import { localDay } from '@/lib/time'
import { play } from '@/lib/sound'
import { drawStoryCard, line1For, type StoryCardData, type StoryGender } from '@/lib/storyCard'
import { QuickProfile } from '@/features/onboarding/Onboarding'
import { useSubulTree } from '@/features/tree/SubulTree'
import { clearPendingWard, pendingWardSlug, rememberPendingWard } from './pending-ward'
import { JORDANIAN_UNIVERSITIES } from './universities'

const OTHER = '__other'
const DECLINE = '__decline'

function wardDateLabels(day: string) {
  const date = new Date(`${day}T12:00:00Z`)
  return {
    hijri: new Intl.DateTimeFormat('ar-JO-u-ca-islamic-umalqura', {
      dateStyle: 'long',
      numberingSystem: 'latn',
      timeZone: 'Asia/Amman',
    }).format(date),
    gregorian: new Intl.DateTimeFormat('ar-JO-u-ca-gregory', {
      dateStyle: 'long',
      numberingSystem: 'latn',
      timeZone: 'Asia/Amman',
    }).format(date),
  }
}

async function createStoryCardBlob(data: StoryCardData): Promise<Blob> {
  await Promise.all([
    document.fonts.load('88px "Fouda Naskh"', data.title),
    document.fonts.load('180px "Thmanyah"', '0123456789,'),
  ])
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1920
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context is unavailable')
  drawStoryCard(ctx, data)
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('Story card PNG encoding failed'))
    }, 'image/png')
  })
}

export function WardPage({
  slug,
  userId,
  authLoading,
  profile,
  profileLoading,
  onProfile,
}: {
  slug: string
  userId: string | null
  authLoading: boolean
  profile: Profile | null
  profileLoading: boolean
  onProfile: (profile: Profile) => void
}) {
  const [ward, setWard] = useState<Ward | null>(null)
  const [latestPublishedWard, setLatestPublishedWard] = useState<Ward | null>(null)
  const [context, setContext] = useState<MyWardContext | null>(null)
  const [stats, setStats] = useState<WardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [saving, setSaving] = useState(false)
  const [showUniversity, setShowUniversity] = useState(false)
  const [university, setUniversity] = useState('')
  const [error, setError] = useState('')
  const [storyCardError, setStoryCardError] = useState<{ key: string; message: string } | null>(null)
  const [preparedStory, setPreparedStory] = useState<{ key: string; blob: Blob } | null>(null)
  const [sharingStory, setSharingStory] = useState(false)
  const isToday = ward?.ward_date === localDay('Asia/Amman')
  const completionLock = useRef(false)
  const gender: StoryGender = profile?.gender ?? null
  const { dropFrom } = useSubulTree()

  useEffect(() => {
    if (authLoading || profileLoading) return
    let alive = true
    void (async () => {
      const currentWard = await getPublishedWard(slug)
      if (!currentWard) {
        setWard(null)
        setLatestPublishedWard(null)
        let latestWard: Ward | null
        try {
          latestWard = await getLatestPublishedWard()
        } catch {
          if (!alive) return
          setError('ما قدرنا نحمّل الورد الجديد. تأكد من اتصالك وحاول مرة ثانية.')
          setLoading(false)
          return
        }
        if (alive) {
          setLatestPublishedWard(latestWard)
          setContext(null)
          setStats(null)
          setLoading(false)
        }
        return
      }
      const [myContext, initialStats] = await Promise.all([
        userId ? getMyWardContext(slug, userId) : Promise.resolve(null),
        getWardStats(slug),
      ])
      if (!alive) return

      let nextContext = myContext
      let nextStats = initialStats
      const pendingSlug = userId ? pendingWardSlug() : null
      if (userId && pendingSlug === slug) {
        if (myContext?.completed || currentWard.ward_date !== localDay('Asia/Amman')) {
          clearPendingWard()
        } else if (myContext?.hasPreviousCompletion) {
          let completed: boolean
          try {
            await completeWard(slug, userId, myContext.university)
            completed = true
          } catch {
            completed = (await getMyWardContext(slug, userId)).completed
            if (!completed && alive) setError('ما قدرنا نسجل إتمامك. تأكد من اتصالك وحاول مرة ثانية.')
          }
          if (completed) {
            dropFrom(null)
            clearPendingWard()
            nextContext = { ...myContext, completed: true }
            try {
              nextStats = await getWardStats(slug)
              if (!nextStats) throw new Error('Ward stats are not available after completion')
            } catch {
              if (alive) setError('تم تسجيل إتمامك، لكن ما قدرنا نجيب العدد الآن. حدّث الصفحة للمحاولة مرة ثانية.')
            }
          }
        } else if (myContext) {
          setShowUniversity(true)
        }
      }

      if (!alive) return
      setLatestPublishedWard(null)
      setWard(currentWard)
      setContext(nextContext)
      setStats(nextStats)
      setLoading(false)
    })().catch(() => {
      if (alive) {
        setError('ما قدرنا نجيب الورد. تأكد من اتصالك وحاول مرة ثانية.')
        setLoading(false)
      }
    })
    return () => {
      alive = false
    }
  }, [authLoading, dropFrom, loadAttempt, profile?.id, profileLoading, slug, userId])

  const storyCardData = useMemo<StoryCardData | null>(() => {
    if (!ward || !context?.completed || !stats) return null
    const universityCount = context.university
      ? stats.universities.find((entry) => entry.university === context.university && entry.count >= 10)
      : undefined
    return {
      title: ward.title,
      count: stats.total,
      gender,
      date: ward.ward_date,
      ...(universityCount
        ? { university: { name: universityCount.university, count: universityCount.count } }
        : {}),
    }
  }, [context, gender, stats, ward])
  const storyCardKey = useMemo(
    () => storyCardData ? JSON.stringify(storyCardData) : '',
    [storyCardData],
  )
  const storyBlob = preparedStory?.key === storyCardKey ? preparedStory.blob : null
  const currentStoryError = storyCardError?.key === storyCardKey ? storyCardError.message : ''

  useEffect(() => {
    if (!storyCardData) return
    let alive = true
    void createStoryCardBlob(storyCardData).then(
      (blob) => {
        if (alive) setPreparedStory({ key: storyCardKey, blob })
      },
      () => {
        if (alive) setStoryCardError({
          key: storyCardKey,
          message: 'ما قدرنا نجهز الصورة. حدّث الصفحة وحاول مرة ثانية.',
        })
      },
    )
    return () => {
      alive = false
    }
  }, [storyCardData, storyCardKey])

  async function shareStoryCard() {
    if (!storyBlob || sharingStory) return
    void play('share')
    const file = new File([storyBlob], 'subul-ward.png', { type: 'image/png' })
    const files = [file]
    setSharingStory(true)
    try {
      if (navigator.canShare?.({ files }) && typeof navigator.share === 'function') {
        await navigator.share({ files })
      } else {
        const url = URL.createObjectURL(storyBlob)
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = 'subul-ward.png'
        anchor.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 0)
      }
    } catch (reason) {
      if (!(reason instanceof DOMException && reason.name === 'AbortError')) {
        setStoryCardError({
          key: storyCardKey,
          message: 'ما قدرنا نشارك الصورة. جرّب مرة ثانية.',
        })
      }
    } finally {
      setSharingStory(false)
    }
  }

  async function saveCompletion(value: string | null, source: HTMLElement | null) {
    if (!ward || !userId || context?.completed || completionLock.current) return
    completionLock.current = true
    setSaving(true)
    setError('')
    try {
      try {
        await completeWard(ward.slug, userId, value)
      } catch {
        const latest = await getMyWardContext(ward.slug, userId)
        if (!latest.completed) throw new Error('Ward completion was not saved')
      }

      void play('rain')
      dropFrom(source)
      window.setTimeout(() => void play('barak'), 600)
      clearPendingWard()
      setContext((current) => ({
        completed: true,
        hasPreviousCompletion: true,
        university: current?.hasPreviousCompletion ? current.university : value,
      }))
      setShowUniversity(false)
      setUniversity(value === null ? DECLINE : value)

      try {
        const latestStats = await getWardStats(ward.slug)
        if (!latestStats) throw new Error('Ward stats are not available after completion')
        setStats(latestStats)
      } catch {
        setError('تم تسجيل إتمامك، لكن ما قدرنا نجيب العدد الآن. حدّث الصفحة للمحاولة مرة ثانية.')
      }
    } catch {
      setError(
        ward.ward_date === localDay('Asia/Amman')
          ? 'ما قدرنا نسجل إتمامك. تأكد من اتصالك وحاول مرة ثانية.'
          : 'انتهى وقت إكمال هذا الورد.',
      )
    } finally {
      completionLock.current = false
      setSaving(false)
    }
  }

  function startSignIn() {
    setError('')
    try {
      rememberPendingWard(slug)
      navigate(PATHS.start)
    } catch {
      setError('ما قدرنا نحفظ مكان رجعتك. جرّب تفتح رابط الورد مرة ثانية.')
    }
  }

  function onComplete(event: MouseEvent<HTMLButtonElement>) {
    if (!ward || !isToday || saving || context?.completed) return
    if (!userId) {
      startSignIn()
    } else if (context?.hasPreviousCompletion) {
      void saveCompletion(context.university, event.currentTarget)
    } else if (context) {
      setUniversity('')
      setShowUniversity(true)
    }
  }

  function submitUniversity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const source = event.nativeEvent instanceof SubmitEvent && event.nativeEvent.submitter instanceof HTMLElement
      ? event.nativeEvent.submitter
      : null
    if (university === DECLINE || university === OTHER) {
      void saveCompletion(null, source)
      return
    }
    if (!JORDANIAN_UNIVERSITIES.some((item) => item === university)) {
      setError('اختار الجامعة من القائمة أو اختار «ما بدي أحكي».')
      return
    }
    void saveCompletion(university, source)
  }

  if (loading || authLoading || profileLoading) {
    return <Screen><SeedLoader label="عم نحمّل الورد" className="self-center py-8" /></Screen>
  }

  if (!ward) {
    return (
      <Screen>
        <div className="flex flex-1 flex-col justify-center gap-4">
          <Title>هالورد خلص</Title>
          <Lede>في ورد جديد بستناك</Lede>
          <Button asChild size="lg">
            <a {...linkTo(latestPublishedWard ? wardPath(latestPublishedWard.slug) : PATHS.welcome)}>
              روح للورد الجديد
            </a>
          </Button>
          {error && <ErrorNote>{error}</ErrorNote>}
          {error && (
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={() => {
                setError('')
                setLoading(true)
                setLoadAttempt((attempt) => attempt + 1)
              }}
            >
              جرّب مرة ثانية
            </Button>
          )}
        </div>
      </Screen>
    )
  }

  if (userId && !profile) {
    return <QuickProfile userId={userId} onSaved={onProfile} />
  }

  const dayEnded = ward.ward_date < localDay('Asia/Amman')
  const dates = wardDateLabels(ward.ward_date)
  return (
    <Screen
      footer={
        context?.completed || dayEnded ? undefined : showUniversity ? (
          <Button type="submit" form="ward-university-form" size="lg" disabled={saving}>
            {saving ? 'عم نسجّل...' : 'سجّل إتمامي'}
          </Button>
        ) : userId ? (
          <Button type="button" size="lg" onClick={onComplete} disabled={saving || !context}>
            أتممت الورد
          </Button>
        ) : (
          <Button type="button" size="lg" onClick={onComplete}>
            أتممت الورد
          </Button>
        )
      }
    >
      <div className="flex flex-col gap-5 pt-4 pb-5">
        <header className="flex flex-col gap-2">
          <Title>{ward.title}</Title>
          <p className="text-sm text-muted">
            <span>{dates.hijri} هـ</span>
            <span aria-hidden> · </span>
            <span>{dates.gregorian} م</span>
          </p>
        </header>

        <p className="whitespace-pre-wrap text-base leading-[1.7] text-text">{ward.description}</p>

        <a
          href={ward.video_url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-12 items-center self-start rounded-input text-base text-sky-strong underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-sky-strong"
        >
          شاهد الفيديو
        </a>

        {error && <ErrorNote>{error}</ErrorNote>}

        {showUniversity && !context?.completed && (
          <form id="ward-university-form" onSubmit={submitUniversity} className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
            <Label htmlFor="ward-university">من أي جامعة؟</Label>
            <select
              id="ward-university"
              required
              value={university}
              onChange={(event) => {
                setUniversity(event.target.value)
                setError('')
              }}
              className="min-h-12 rounded-input border border-line bg-surface px-3 text-base text-text outline-none focus-visible:ring-2 focus-visible:ring-sky-strong"
            >
              <option value="" disabled>اختار من القائمة</option>
              {JORDANIAN_UNIVERSITIES.map((name) => <option key={name} value={name}>{name}</option>)}
              <option value={OTHER}>أخرى</option>
              <option value={DECLINE}>ما بدي أحكي</option>
            </select>
          </form>
        )}

        {context?.completed && stats && (
          <section aria-live="polite" className="flex flex-col gap-3 rounded-card bg-growth-soft p-4">
            <p className="text-base text-growth">
              إنت واحد من <span className="num">{stats.total}</span> أتمّوا هالورد
            </p>
            {stats.universities.length > 0 && (
              <ul className="flex flex-col gap-1 border-t border-growth/20 pt-3 text-sm text-muted">
                {stats.universities.map(({ university: name, count }) => (
                  <li key={name} className="flex items-center justify-between gap-3">
                    <span>{name}</span>
                    <span className="num">{count}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {context?.completed && stats && (
          <div className="flex flex-col gap-2">
            <Button type="button" size="lg" data-story-line={line1For(gender)}
              onClick={() => void shareStoryCard()} disabled={!storyBlob || sharingStory}>
              شارك على الستوري
            </Button>
            {!storyBlob && !currentStoryError && (
              <p role="status" className="text-center text-sm text-muted">عم نجهز صورة الستوري...</p>
            )}
            {currentStoryError && <ErrorNote>{currentStoryError}</ErrorNote>}
          </div>
        )}

        {dayEnded && stats && (
          <section aria-labelledby="final-stats-title" className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
            <h2 id="final-stats-title" className="text-title text-ink">الأعداد النهائية</h2>
            <p className="text-base text-text">
              <span className="num">{stats.total}</span> أتمّوا هالورد
            </p>
            {stats.universities.length > 0 && (
              <ul className="flex flex-col gap-1 border-t border-line pt-3 text-sm text-muted">
                {stats.universities.map(({ university: name, count }) => (
                  <li key={name} className="flex items-center justify-between gap-3">
                    <span>{name}</span>
                    <span className="num">{count}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {dayEnded && !stats && !error && (
          <p role="status" className="rounded-card border border-dashed border-line p-4 text-sm text-muted">
            ما في إتمام مسجّل لهذا الورد.
          </p>
        )}
      </div>
    </Screen>
  )
}
