import { SeedLoader } from '@/components/motion'
import { lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react'
import { PATHS, back, landingPath, mayStayOn, navigate, signedOutPath, usePath, wardPath, wardSlugFromPath } from '@/app/router'
import { AccountMenuContext } from '@/components/account-menu-context'
import { ErrorNote, Screen } from '@/components/screen'
import { Button } from '@/components/ui/button'
import { AccountMenu } from '@/features/account/AccountMenu'
import { useSession } from '@/features/auth/use-session'
import { Today } from '@/features/today/Today'
import { Onboarding, pendingOnboardingStep } from '@/features/onboarding/Onboarding'
import { Privacy } from '@/features/privacy/Privacy'
import { stumbleFirst } from '@/features/stumble/use-stumble'
import { del, get, set } from 'idb-keyval'
import { hasSkippedInstall, isStandalone, shouldOfferInstall } from '@/lib/install'
import { InstallGuide, installGuideApplies } from '@/features/install/InstallGuide'
import { getCatalog, getMyHabits, getProfile, type CatalogHabit, type MyHabit, type Profile } from '@/lib/data'
import { pendingWardSlug } from '@/features/wards/pending-ward'
import { supabase } from '@/lib/supabase'

// The welcome page loads as its own chunk, so the app's bundle doesn't carry it.
const Welcome = lazy(() => import('@/features/welcome/Welcome').then((m) => ({ default: m.Welcome })))
const SignIn = lazy(() => import('@/features/auth/SignIn').then((m) => ({ default: m.SignIn })))
const Mentor = lazy(() => import('@/features/mentor/Mentor').then((m) => ({ default: m.Mentor })))
const Stumble = lazy(() => import('@/features/stumble/Stumble').then((m) => ({ default: m.Stumble })))
const Admin = lazy(() => import('@/features/admin/Admin').then((m) => ({ default: m.Admin })))
const WardPage = lazy(() => import('@/features/wards/WardPage').then((m) => ({ default: m.WardPage })))

type Loaded = { userId: string; profile: Profile | null; habits: MyHabit[]; catalog: CatalogHabit[] }

/**
 * Account data, offline-first: the device copy when there is no network (or the network is slow),
 * the server's otherwise, which then refreshes the device copy.
 */
const NETWORK_WAIT_MS = 4000
async function fetchAccount(id: string): Promise<Omit<Loaded, 'userId'>> {
  const key = `u:${id}:account`
  const cached = await get<Omit<Loaded, 'userId'>>(key)
  if (cached && !navigator.onLine) return cached
  const fromServer = Promise.all([getProfile(id), getMyHabits(), getCatalog()]).then(async ([profile, habits, catalog]) => {
    await set(key, { profile, habits, catalog })
    return { profile, habits, catalog }
  })
  if (!cached) return fromServer
  const slow = new Promise<null>((r) => window.setTimeout(() => r(null), NETWORK_WAIT_MS))
  return (await Promise.race([fromServer.catch(() => null), slow])) ?? cached
}

function Splash({ stage }: { stage: 'session' | 'account' }) {
  return (
    <main aria-busy="true" data-stage={stage} className="flex min-h-dvh items-center justify-center bg-paper">
      <SeedLoader label="عم نحمّل" />
    </main>
  )
}

export function App() {
  const session = useSession()
  const path = usePath()
  const wardSlug = wardSlugFromPath(path)
  const userId = session.status === 'signed-in' ? session.userId : null
  const [data, setData] = useState<Loaded | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [onboarding, setOnboarding] = useState(false)

  const apply = useCallback((id: string, { profile, habits, catalog }: Omit<Loaded, 'userId'>) => {
    setLoadError(false)
    setData({ userId: id, profile, habits, catalog })
    setOnboarding(!profile || (profile.role === 'participant' && (habits.length === 0 || pendingOnboardingStep() !== null)))
  }, [])
  const load = useCallback(
    (id: string) =>
      fetchAccount(id).then(
        (account) => apply(id, account),
        () => setLoadError(true),
      ),
    [apply],
  )

  useEffect(() => {
    if (!userId) return
    let alive = true
    fetchAccount(userId).then(
      (account) => alive && apply(userId, account),
      () => alive && setLoadError(true),
    )
    return () => {
      alive = false
    }
  }, [userId, apply])
  // Data from a previous account never shows for the next one.
  const current = data && data.userId === userId ? data : null
  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    // The cached account (name, role) goes; unsent day logs stay, keyed to their owner, for the next sign-in.
    if (userId) await del(`u:${userId}:account`).catch(() => undefined)

    setData(null)
    setLoadError(false)
    setOnboarding(false)
    const soundState = Object.entries(localStorage).filter(
      ([key]) => key === 'subul:sound' || key.startsWith('subul:sound:voice:'),
    )
    localStorage.clear()
    for (const [key, value] of soundState) localStorage.setItem(key, value)
    sessionStorage.clear()
    window.location.replace(PATHS.welcome)
  }, [userId])
  const [installOpen, setInstallOpen] = useState(false)
  // The one repeat ask, 3 days after the first «لاحقًا» (never during onboarding, never blocking).
  const askAgain = Boolean(current?.profile) && !onboarding && hasSkippedInstall() && shouldOfferInstall() && installGuideApplies()
  const [askedAgain, setAskedAgain] = useState(false)
  const showRepeat = askAgain && !askedAgain && !installOpen
  const canInstall = installGuideApplies()
  const accountMenu = userId
    ? <AccountMenu role={current?.profile?.role ?? 'participant'} onSignOut={signOut} onInstall={canInstall ? () => setInstallOpen(true) : undefined} />
    : null
  const withAccountMenu = (content: ReactNode) => (
    <AccountMenuContext.Provider value={accountMenu}>
      {(installOpen || showRepeat) && !onboarding
        ? <InstallGuide skippable={showRepeat} onDone={() => { setInstallOpen(false); setAskedAgain(true) }} />
        : content}
    </AccountMenuContext.Provider>
  )

  // The path mirrors the screen; it never carries identifiers. /privacy is readable in every state.
  const onPrivacy = path === PATHS.privacy
  const onStumble = path === PATHS.stumble
  const admin = Boolean(current?.profile?.role === 'admin')
  const mentor = Boolean(current?.profile?.role === 'mentor')
  const screen = session.status === 'loading'
    ? 'loading'
    : !userId
      ? 'signed-out'
      : !current
        ? 'loading'
        : onboarding
          ? 'onboarding'
          : admin
            ? 'admin'
            : mentor
              ? 'mentor'
              : 'today'
  useEffect(() => {
    if (userId) {
      const pending = pendingWardSlug()
      if (pending && !wardSlug) {
        navigate(wardPath(pending), { replace: true })
        return
      }
    }
    if (wardSlug) return
    if (screen === 'signed-out') {
      const to = signedOutPath(window.location.pathname, isStandalone())
      if (to !== window.location.pathname) navigate(to, { replace: true })
    } else if (onPrivacy) return
    else if (screen === 'onboarding') navigate(PATHS.onboarding, { replace: true })
    else if (screen === 'admin' || screen === 'mentor' || screen === 'today') {
      if (!mayStayOn(screen === 'today' ? 'participant' : screen, path)) navigate(landingPath(screen === 'today' ? 'participant' : screen), { replace: true })
    }
  }, [screen, onPrivacy, path, userId, wardSlug])

  if (onPrivacy)
    return withAccountMenu(
      <Privacy
        signedIn={Boolean(userId)}
        onBack={() =>
          back(
            current?.profile?.role === 'admin'
              ? PATHS.admin
              : current?.profile?.role === 'mentor'
                ? PATHS.mentor
                : userId
                  ? PATHS.today
                  : PATHS.welcome,
          )
        }
      />
    )
  if (wardSlug) {
    return withAccountMenu(
      <Suspense fallback={<Splash stage="account" />}>
        <WardPage
          key={`${wardSlug}:${userId ?? 'visitor'}`}
          slug={wardSlug}
          userId={userId}
          authLoading={session.status === 'loading'}
          profile={current?.profile ?? null}
          profileLoading={session.status === 'loading' || Boolean(userId && !current)}
          onProfile={(profile) => setData((d) => (d ? { ...d, profile } : d))}
        />
      </Suspense>
    )
  }
  if (session.status === 'loading') return <Splash stage="session" />
  if (session.status === 'signed-out') {
    if (path === PATHS.start) return (
      <Suspense fallback={<Splash stage="session" />}>
        <SignIn linkError={session.linkError} />
      </Suspense>
    )
    if (path === PATHS.welcome && !isStandalone())
      return (
        <Suspense fallback={<Splash stage="session" />}>
          <Welcome />
        </Suspense>
      )
    return <Splash stage="session" />
  }
  if (loadError)
    return withAccountMenu(
      <Screen footer={<Button size="lg" onClick={() => userId && load(userId)}>نجرّب كمان مرة</Button>}>
        <div className="flex flex-1 flex-col justify-center">
          <ErrorNote>ما قدرنا نجيب بياناتك. يبدو النت مقطوع.</ErrorNote>
        </div>
      </Screen>
    )
  if (!current || !userId) return <Splash stage="account" />

  if (onboarding)
    return withAccountMenu(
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
  if (!current.profile) return <Splash stage="account" />

  const today = (
    <Today
      userId={userId}
      profile={current.profile}
      habits={current.habits}
      catalog={current.catalog}
      onChanged={() => void load(userId)}
    />
  )
  if (current.profile.role === 'admin') {
    if (path === PATHS.mentor) return withAccountMenu(
      <Suspense fallback={<Splash stage="account" />}>
        <Mentor />
      </Suspense>
    )
    if (path === PATHS.today) return withAccountMenu(today)
    return withAccountMenu(
      <Suspense fallback={<Splash stage="account" />}>
        <Admin />
      </Suspense>
    )
  }
  if (current.profile.role === 'mentor') {
    if (path === PATHS.today) return withAccountMenu(today)
    return (
      withAccountMenu(
        <Suspense fallback={<Splash stage="account" />}>
          <Mentor />
        </Suspense>
      )
    )
  }
  if (onStumble)
    return withAccountMenu(
      <Suspense fallback={<Splash stage="account" />}>
        <Stumble gender={current.profile.gender} first={stumbleFirst()} onBack={() => back(PATHS.today)} />
      </Suspense>
    )
  return withAccountMenu(today)
}
