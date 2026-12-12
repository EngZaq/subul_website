import { useCallback, useEffect, useState } from 'react'
import { PATHS, navigate } from '@/app/router'
import { ErrorNote, Screen } from '@/components/screen'
import { Button } from '@/components/ui/button'
import { SignIn } from '@/features/auth/SignIn'
import { useSession } from '@/features/auth/use-session'
import { Onboarding, pendingOnboardingStep } from '@/features/onboarding/Onboarding'
import { Today } from '@/features/today/Today'
import { getMyHabits, getProfile, type MyHabit, type Profile } from '@/lib/data'

type Loaded = { userId: string; profile: Profile | null; habits: MyHabit[] }

async function fetchAccount(id: string) {
  const [profile, habits] = await Promise.all([getProfile(id), getMyHabits()])
  return { profile, habits }
}

function Splash() {
  return <main aria-busy="true" aria-label="عم نحمّل" className="min-h-dvh bg-paper" />
}

export function App() {
  const session = useSession()
  const userId = session.status === 'signed-in' ? session.session.user.id : null
  const [data, setData] = useState<Loaded | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [onboarding, setOnboarding] = useState(false)

  const apply = useCallback((id: string, profile: Profile | null, habits: MyHabit[]) => {
    setLoadError(false)
    setData({ userId: id, profile, habits })
    setOnboarding(!profile || habits.length === 0 || pendingOnboardingStep() !== null)
  }, [])
  const load = useCallback(
    (id: string) =>
      fetchAccount(id).then(
        ({ profile, habits }) => apply(id, profile, habits),
        () => setLoadError(true),
      ),
    [apply],
  )

  useEffect(() => {
    if (!userId) return
    let alive = true
    fetchAccount(userId).then(
      ({ profile, habits }) => alive && apply(userId, profile, habits),
      () => alive && setLoadError(true),
    )
    return () => {
      alive = false
    }
  }, [userId, apply])
  // Data from a previous account never shows for the next one.
  const current = data && data.userId === userId ? data : null

  // The path mirrors the screen; it never carries identifiers.
  const screen = !userId ? 'signin' : !current ? 'loading' : onboarding ? 'welcome' : 'today'
  useEffect(() => {
    if (screen === 'signin') navigate(PATHS.signIn, { replace: true })
    else if (screen === 'welcome') navigate(PATHS.welcome, { replace: true })
    else if (screen === 'today') navigate(PATHS.today, { replace: true })
  }, [screen])

  if (session.status === 'loading') return <Splash />
  if (session.status === 'signed-out') return <SignIn linkError={session.linkError} />
  if (loadError)
    return (
      <Screen footer={<Button size="lg" onClick={() => userId && load(userId)}>جرّب كمان مرة</Button>}>
        <div className="flex flex-1 flex-col justify-center">
          <ErrorNote>ما قدرنا نجيب بياناتك. تأكد من الإنترنت وجرّب كمان مرة.</ErrorNote>
        </div>
      </Screen>
    )
  if (!current || !userId) return <Splash />

  if (onboarding)
    return (
      <Onboarding
        userId={userId}
        profile={current.profile}
        hasHabits={current.habits.length > 0}
        onProfile={(profile) => setData((d) => (d ? { ...d, profile } : d))}
        onDone={() => {
          setOnboarding(false)
          void load(userId)
        }}
      />
    )
  if (!current.profile) return <Splash />
  return <Today profile={current.profile} habits={current.habits} />
}
