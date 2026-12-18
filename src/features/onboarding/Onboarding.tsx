import { SeedLoader } from '@/components/motion'
import { ArrowLeft, ArrowRight, Check, Lock } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { ChoiceList } from '@/components/choice'
import { ErrorNote, Lede, Screen, Title } from '@/components/screen'
import { HabitEmptyState } from '@/components/habit-empty-state'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea } from '@/components/ui/input'
import {
  createProfile, getCatalog, getPublicText, saveHabits, saveLetterToSelf, updateProfile,
  type CatalogHabit, type Gender, type Prayer, type Profile, type PublicText,
} from '@/lib/data'
import { Privacy } from '@/features/privacy/Privacy'
import { canPromptInstall, isIos, isStandalone, onInstallAvailability, promptInstall } from '@/lib/install'
import { ACTIVE_CAP, monthOf, suggestHabits } from '@/lib/journey'
import { g } from '@/lib/gender'
import { localDay } from '@/lib/time'
import { cn } from '@/lib/utils'
import { PATHS } from '@/app/router'
import { IosInstallSteps } from './install-steps'
import { NOT_YET, ONBOARDING_QUESTIONS, QUESTIONS_INTRO } from './questions'

type Step = 'profile' | 'note' | `q${number}` | 'habits' | 'anchor' | 'reward' | 'letter' | 'install'

/** Resume point after habits are saved (the later steps are optional). Not personal data. */
const RESUME_KEY = 'subul:onboarding-step'
export const pendingOnboardingStep = () => localStorage.getItem(RESUME_KEY) as Step | null
const setResume = (s: Step | null) => (s ? localStorage.setItem(RESUME_KEY, s) : localStorage.removeItem(RESUME_KEY))

/** The letter from Subul shows once on this device, right after the profile. Not personal data. */
const NOTE_SEEN_KEY = 'subul:subul-letter-seen'

export const PRAYER_NAMES: Record<Prayer, string> = {
  fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء',
}

const NETWORK_ERROR = 'ما قدرنا نحفظ، يبدو النت مقطوع. لما يرجع، نفس الزر بيكمّل.'

export function Onboarding({
  userId,
  profile,
  hasHabits,
  onProfile,
  onDone,
}: {
  userId: string
  profile: Profile | null
  hasHabits: boolean
  onProfile: (p: Profile) => void
  onDone: () => void
}) {
  const [noteSeen] = useState(() => localStorage.getItem(NOTE_SEEN_KEY) === '1')
  const [step, setStep] = useState<Step>(() =>
    !profile ? 'profile' : hasHabits ? (pendingOnboardingStep() ?? 'anchor') : noteSeen ? 'q0' : 'note',
  )
  // The letter from Subul: undefined while loading, null when not approved yet or unreachable (then skipped).
  const [letter, setLetter] = useState<PublicText | null | undefined>(noteSeen || hasHabits ? null : undefined)
  const [catalog, setCatalog] = useState<CatalogHabit[] | null>(null)
  const [catalogError, setCatalogError] = useState(false)
  const [answers, setAnswers] = useState<Record<string, number>>({})

  useEffect(() => {
    getCatalog().then(setCatalog, () => setCatalogError(true))
  }, [])
  useEffect(() => {
    if (letter !== undefined) return
    getPublicText('subul_letter').then(setLetter, () => setLetter(null))
  }, [letter])

  const questions = useMemo(
    () => ONBOARDING_QUESTIONS.flatMap((q) => {
      const habit = catalog?.find((h) => h.id === q.habitId)
      return habit ? [{ ...q, habit }] : []
    }),
    [catalog],
  )

  const gender = profile?.gender ?? 'male' // every step that uses it comes after the profile is saved
  const today = localDay()
  const cap = ACTIVE_CAP[monthOf(today)]
  const order: Step[] = ['profile', ...(letter === null ? [] : (['note'] as Step[])), ...questions.map((_, i) => `q${i}` as Step), 'habits', 'anchor', 'reward', 'letter', 'install']
  const index = Math.max(0, order.indexOf(step))
  const advancing = useRef(false)
  const go = (s: Step) => {
    advancing.current = false
    if (['anchor', 'reward', 'letter', 'install'].includes(s)) setResume(s)
    setStep(s)
    window.scrollTo({ top: 0 })
  }
  const next = () => {
    const n = order[index + 1]
    if (!n) {
      setResume(null)
      onDone()
    } else go(n)
  }
  // Back works within the questions and habits; the profile is saved once, and later steps save as they go.
  const previous = order[index - 1]
  const canGoBack = Boolean(previous) && previous !== 'profile' && !['anchor', 'reward', 'letter', 'install'].includes(step)

  const top = (
    <div className="flex h-12 items-center gap-3">
      {canGoBack ? (
        <Button variant="ghost" size="icon" onClick={() => previous && go(previous)} aria-label="رجوع" className="-ms-3 text-muted">
          <ArrowRight />
        </Button>
      ) : (
        <span className="size-12 -ms-3" />
      )}
      <div
        className="h-1 flex-1 overflow-hidden rounded-pill bg-line"
        role="progressbar"
        aria-label="التقدم بالبداية"
        aria-valuemin={1}
        aria-valuemax={order.length}
        aria-valuenow={index + 1}
      >
        <div
          className="h-full rounded-pill bg-sky transition-[width] duration-250 ease-calm"
          style={{ width: `${((index + 1) / order.length) * 100}%` }}
        />
      </div>
      <span className="num w-12 text-end text-xs text-muted">
        {index + 1}/{order.length}
      </span>
    </div>
  )

  if (step === 'profile') return <ProfileStep top={top} userId={userId} onSaved={(p) => { onProfile(p); next() }} />
  if (step === 'note') {
    if (letter === null) return <SkipTo onSkip={() => go('q0')} />
    return (
      <NoteStep
        top={top}
        text={letter && (gender === 'female' && letter.f ? letter.f : letter.m)}
        onNext={() => {
          localStorage.setItem(NOTE_SEEN_KEY, '1')
          go('q0')
        }}
      />
    )
  }

  if (!catalog) {
    return (
      <Screen top={top}>
        <div className="flex flex-1 flex-col justify-center gap-4">
          {catalogError ? (
            <>
              <ErrorNote>ما قدرنا نجيب قائمة العادات. يبدو النت مقطوع.</ErrorNote>
              <Button variant="outline" onClick={() => { setCatalogError(false); getCatalog().then(setCatalog, () => setCatalogError(true)) }}>
                نجرّب كمان مرة
              </Button>
            </>
          ) : (
            <SeedLoader label="عم نحمّل" className="self-center py-8" />
          )}
        </div>
      </Screen>
    )
  }

  if (step.startsWith('q')) {
    const qi = Number(step.slice(1))
    const q = questions[qi]
    if (!q) return <SkipTo onSkip={() => go('habits')} />
    return (
      <Screen top={top}>
        <div className="flex flex-col gap-6 pt-6">
          {qi === 0 && <Lede>{QUESTIONS_INTRO}</Lede>}
          <Title>{q.question}</Title>
          <ChoiceList
            label={q.question}
            value={answers[q.habitId]}
            options={[{ value: -1, label: NOT_YET }, ...q.habit.levels.map((label, level) => ({ value: level, label }))]}
            onChange={(v) => {
              setAnswers((a) => ({ ...a, [q.habitId]: v }))
              if (advancing.current) return
              advancing.current = true
              window.setTimeout(next, 250) // let the check land before moving on
            }}
          />
        </div>
      </Screen>
    )
  }

  if (step === 'habits') {
    if (catalog.length === 0) {
      return (
        <Screen top={top}>
          <div className="flex flex-1 flex-col justify-center pt-6">
            <HabitEmptyState />
          </div>
        </Screen>
      )
    }
    return (
      <HabitsStep
        top={top}
        gender={gender}
        userId={userId}
        catalog={catalog}
        cap={cap}
        initial={suggestHabits(
          catalog.filter((h) => !h.isPrivate).map((h) => ({ habitId: h.id, sort: h.sort, current: answers[h.id] ?? -1 }))
            .filter((p) => questions.some((q) => q.habitId === p.habitId)),
          cap,
        )}
        onSaved={next}
      />
    )
  }
  if (step === 'anchor') return <AnchorStep top={top} gender={gender} userId={userId} initial={profile?.reminder_after ?? 'isha'} onSaved={next} />
  if (step === 'reward') return <RewardStep top={top} gender={gender} userId={userId} onSaved={next} />
  if (step === 'letter') return <LetterStep top={top} gender={gender} userId={userId} onSaved={next} />
  return <InstallStep top={top} gender={gender} onDone={next} />
}

// ---------- Steps ----------

/** A short letter from Subul before the questions (approved text only; gendered by the profile). */
function NoteStep({ top, text, onNext }: { top: ReactNode; text: string | undefined; onNext: () => void }) {
  return (
    <Screen top={top} footer={<Button size="lg" onClick={onNext} disabled={!text}>يلا نبلّش</Button>}>
      <div className="flex flex-1 flex-col justify-center gap-6 py-8">
        <Title>رسالة من سُبُل</Title>
        {text ? (
          <div className="flex flex-col gap-4 rounded-card bg-surface p-6">
            <p className="text-title leading-[1.9] text-pretty text-text">{text}</p>
            <p className="border-t border-line pt-3 text-sm text-muted">فريق سُبُل</p>
          </div>
        ) : (
          <SeedLoader label="عم نحمّل" className="self-center py-8" />
        )}
      </div>
    </Screen>
  )
}

/** Moves on after render (never update state while rendering). */
function SkipTo({ onSkip }: { onSkip: () => void }) {
  const done = useRef(false)
  useEffect(() => {
    if (done.current) return
    done.current = true
    onSkip()
  })
  return null
}

function normaliseWhatsapp(raw: string): string {
  const s = raw.replace(/[\s\-()]/g, '').replace(/^00/, '+')
  return s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
}

const GENDERS = [['male', 'شب'], ['female', 'بنت']] as const

function ProfileStep({
  top, userId, onSaved, quick = false,
}: {
  top: ReactNode
  userId: string
  onSaved: (p: Profile) => void
  quick?: boolean
}) {
  const [name, setName] = useState('')
  const [gender, setGender] = useState<Gender | undefined>()
  const [whatsapp, setWhatsapp] = useState('')
  const [privacyOpen, setPrivacyOpen] = useState(false)
  const whyButton = useRef<HTMLButtonElement>(null)
  const returnedFromPrivacy = useRef(false)
  useEffect(() => {
    if (privacyOpen) returnedFromPrivacy.current = true
    else if (returnedFromPrivacy.current) whyButton.current?.focus()
  }, [privacyOpen])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  // ARIA radio pattern: one tab stop, arrows move and select (RTL: left is "next").
  function onGenderKey(e: KeyboardEvent<HTMLDivElement>) {
    const step = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const i = GENDERS.findIndex(([v]) => v === gender)
    const nextIndex = (Math.max(i, 0) + (i < 0 ? 0 : step) + GENDERS.length) % GENDERS.length
    const nextGender = GENDERS[nextIndex]
    if (nextGender) setGender(nextGender[0])
    const buttons = e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')
    buttons[nextIndex]?.focus()
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const phone = normaliseWhatsapp(whatsapp)
    const errs: Record<string, string> = {}
    if (name.trim().length < 2 || name.trim().length > 40) errs.name = 'الاسم لازم يكون حرفين على الأقل.'
    if (!gender) errs.gender = 'باقي اختيار المجموعة.'
    if (!/^\+?[0-9]{8,15}$/.test(phone)) errs.whatsapp = 'رقم الواتساب مش مكتمل، مثل 0791234567'
    setErrors(errs)
    if (Object.keys(errs).length || !gender) return
    setSaving(true)
    setSaveError('')
    try {
      onSaved(await createProfile(userId, { displayName: name.trim(), gender, whatsapp: phone }))
    } catch {
      setSaveError(NETWORK_ERROR)
      setSaving(false)
    }
  }

  // The privacy page opens in place, so nothing typed here is lost.
  if (privacyOpen) return <Privacy onBack={() => setPrivacyOpen(false)} />

  return (
    <Screen
      top={top}
      footer={
        <>
          {saveError && <ErrorNote>{saveError}</ErrorNote>}
          <Button type="submit" form="profile-form" size="lg" disabled={saving}>
            {saving && <SeedLoader label="" size={20} />}
            يلا نكمّل
          </Button>
        </>
      }
    >
      <form id="profile-form" onSubmit={submit} noValidate className="flex flex-col gap-6 pt-6">
        <div className="flex flex-col gap-2">
          <Title>أهلًا فيك</Title>
          <Lede>بدنا نتعرّف عليك بثلاث أشياء بس.</Lede>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="name">{quick ? 'اسمك' : 'الاسم اللي نناديك فيه'}</Label>
          <Input id="name" autoComplete="given-name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(errors.name) || undefined} aria-describedby={errors.name ? 'name-error' : undefined} />
          {quick && <p className="text-sm text-muted">بيشوفه فريق سُبُل بس</p>}
          {errors.name && <p id="name-error" className="text-sm text-danger">{errors.name}</p>}
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm text-text" id="gender-label">المجموعة</span>
          <div role="radiogroup" aria-labelledby="gender-label" aria-describedby={errors.gender ? 'gender-hint gender-error' : 'gender-hint'}
            aria-invalid={Boolean(errors.gender) || undefined} className="grid grid-cols-2 gap-2" onKeyDown={onGenderKey}>
            {GENDERS.map(([v, label], i) => (
              <button key={v} type="button" role="radio" aria-checked={gender === v} onClick={() => setGender(v)}
                tabIndex={gender === v || (!gender && i === 0) ? 0 : -1}
                className={cn(
                  'flex h-12 items-center justify-center gap-2 rounded-card border bg-surface text-base outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-sky-strong',
                  gender === v ? 'border-ink text-ink' : 'border-line text-text',
                )}>
                {gender === v && <Check className="size-4" aria-hidden />}
                {label}
              </button>
            ))}
          </div>
          <p id="gender-hint" className="text-sm text-muted">مجموعات الشباب والبنات منفصلة، وهالاختيار ما بيتغيّر بعدين.</p>
          {errors.gender && <p id="gender-error" className="text-sm text-danger">{errors.gender}</p>}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="whatsapp">رقم الهاتف (واتساب)</Label>
          <Input id="whatsapp" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" className="num text-start"
            placeholder="07XXXXXXXX" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)}
            aria-invalid={Boolean(errors.whatsapp) || undefined} aria-describedby={errors.whatsapp ? 'whatsapp-error' : undefined} />
          {errors.whatsapp && <p id="whatsapp-error" className="text-sm text-danger">{errors.whatsapp}</p>}
          {quick ? (
            <a href={PATHS.privacy} target="_blank" rel="noopener noreferrer"
              className="-ms-1 flex min-h-12 w-fit items-center gap-1 rounded-input px-1 text-sm text-sky-strong outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-strong">
              ليش بنطلب رقمك؟
              <ArrowLeft aria-hidden className="size-4" />
            </a>
          ) : (
            <button ref={whyButton} type="button" onClick={() => setPrivacyOpen(true)}
              className="-ms-1 flex min-h-12 w-fit items-center gap-1 rounded-input px-1 text-sm text-sky-strong outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-strong">
              ليش بنطلب رقمك؟
              <ArrowLeft aria-hidden className="size-4" />
            </button>
          )}
        </div>
      </form>
    </Screen>
  )
}

export function QuickProfile({ userId, onSaved }: { userId: string; onSaved: (p: Profile) => void }) {
  return <ProfileStep top={null} userId={userId} onSaved={onSaved} quick />
}

function HabitsStep({
  top, gender, userId, catalog, cap, initial, onSaved,
}: {
  top: ReactNode
  gender: Gender
  userId: string
  catalog: CatalogHabit[]
  cap: number
  initial: { habitId: string; level: number }[]
  onSaved: () => void
}) {
  const [chosen, setChosen] = useState(initial)
  const [open, setOpen] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const byId = new Map(catalog.map((h) => [h.id, h]))
  const others = catalog.filter((h) => !chosen.some((c) => c.habitId === h.id))
  const full = chosen.length >= cap

  async function save() {
    setSaving(true)
    setError('')
    try {
      await saveHabits(userId, chosen)
      onSaved()
    } catch {
      setError(NETWORK_ERROR)
      setSaving(false)
    }
  }

  return (
    <Screen
      top={top}
      footer={
        <>
          {error && <ErrorNote>{error}</ErrorNote>}
          <Button size="lg" onClick={save} disabled={saving || chosen.length === 0}>
            {saving && <SeedLoader label="" size={20} />}
            تمام، هدول عاداتي
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-6 pt-6">
        <div className="flex flex-col gap-2">
          <Title>اقتراحنا لبدايتك</Title>
          <Lede>{g(gender, 'كل عادة بحدّ بتقدر تثبت عليه كل يوم. اضغط على أي وحدة لتغيّر مستواها.', 'كل عادة بحدّ بتقدري تثبتي عليه كل يوم. اضغطي على أي وحدة لتغيّري مستواها.')}</Lede>
        </div>

        <ul className="flex flex-col gap-2">
          {chosen.map((c) => {
            const h = byId.get(c.habitId)
            if (!h) return null
            const expanded = open === c.habitId
            return (
              <li key={c.habitId} className="rounded-card border border-line bg-surface">
                <div className="flex min-h-16 items-center gap-3 ps-4 pe-2">
                  <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : c.habitId)}
                    className="flex flex-1 flex-col items-start py-3 text-start outline-none focus-visible:ring-2 focus-visible:ring-sky-strong rounded-input">
                    <span className="flex items-center gap-2 text-base text-text">
                      {h.name}
                      {h.isPrivate && <Lock aria-label="خاصة فيك" className="size-3.5 text-muted" />}
                    </span>
                    <span className="text-sm text-muted">{h.levels[c.level]}</span>
                  </button>
                  <Button variant="ghost" size="sm" className="text-muted"
                    onClick={() => setChosen((cs) => cs.filter((x) => x.habitId !== c.habitId))}>
                    {g(gender, 'شيلها', 'شيليها')}
                  </Button>
                </div>
                {expanded && (
                  <div className="border-t border-line p-3">
                    <ChoiceList
                      label={`مستوى ${h.name}`}
                      value={c.level}
                      options={h.levels.map((label, level) => ({ value: level, label, hint: level === 0 ? 'الحد الأدنى' : undefined }))}
                      onChange={(level) => {
                        setChosen((cs) => cs.map((x) => (x.habitId === c.habitId ? { ...x, level } : x)))
                        setOpen(null)
                      }}
                    />
                  </div>
                )}
              </li>
            )
          })}
        </ul>

        {others.length > 0 && (
          <div className="flex flex-col gap-2">
            <h2 className="text-sm text-muted">
              {full ? (
                <>بهالشهر بنبدأ بـ<span className="num">{cap}</span> عادات. {g(gender, 'شيل وحدة لتضيف غيرها.', 'شيلي وحدة لتضيفي غيرها.')}</>
              ) : (
                g(gender, 'عادات ثانية بتقدر تضيفها', 'عادات ثانية بتقدري تضيفيها')
              )}
            </h2>
            <ul className="flex flex-wrap gap-2">
              {others.map((h) => (
                <li key={h.id}>
                  <button type="button" disabled={full}
                    onClick={() => setChosen((cs) => [...cs, { habitId: h.id, level: 0 }])}
                    className="flex h-12 items-center gap-1.5 rounded-pill border border-dashed border-line bg-paper px-4 text-sm text-text outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-sky-strong enabled:hover:border-ink disabled:opacity-50">
                    {h.isPrivate && <Lock aria-hidden className="size-3.5 text-muted" />}
                    {h.name}
                  </button>
                </li>
              ))}
            </ul>
            {others.some((h) => h.isPrivate) && (
              <p className="flex items-center gap-1.5 text-xs text-muted">
                <Lock aria-hidden className="size-3" /> العادة الخاصة بتضل إلك لحالك، ما بتظهر لحدا.
              </p>
            )}
          </div>
        )}
      </div>
    </Screen>
  )
}

function AnchorStep({ top, gender, userId, initial, onSaved }: { top: ReactNode; gender: Gender; userId: string; initial: Prayer; onSaved: () => void }) {
  const [value, setValue] = useState<Prayer>(initial)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  async function save() {
    setSaving(true)
    setError('')
    try {
      await updateProfile(userId, { reminder_after: value })
      onSaved()
    } catch {
      setError(NETWORK_ERROR)
      setSaving(false)
    }
  }
  return (
    <Screen top={top} footer={<>{error && <ErrorNote>{error}</ErrorNote>}<Button size="lg" onClick={save} disabled={saving}>{saving && <SeedLoader label="" size={20} />}تمام</Button></>}>
      <div className="flex flex-col gap-6 pt-6">
        <div className="flex flex-col gap-2">
          <Title>{g(gender, 'بعد أي صلاة رح تسجّل يومك؟', 'بعد أي صلاة رح تسجّلي يومك؟')}</Title>
          <Lede>{g(gender, 'بنذكّرك مرة وحدة بعدها، وإذا سجّلت قبل ما بنذكّرك أصلًا.', 'بنذكّرك مرة وحدة بعدها، وإذا سجّلتي قبل ما بنذكّرك أصلًا.')}</Lede>
        </div>
        <ChoiceList label="صلاة التذكير" value={value} onChange={setValue}
          options={(Object.keys(PRAYER_NAMES) as Prayer[]).map((p) => ({ value: p, label: PRAYER_NAMES[p] }))} />
      </div>
    </Screen>
  )
}

function RewardStep({ top, gender, userId, onSaved }: { top: ReactNode; gender: Gender; userId: string; onSaved: () => void }) {
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  async function save() {
    if (!text.trim()) return onSaved()
    setSaving(true)
    setError('')
    try {
      await updateProfile(userId, { reward_text: text.trim() })
      onSaved()
    } catch {
      setError(NETWORK_ERROR)
      setSaving(false)
    }
  }
  return (
    <Screen top={top} footer={
      <>
        {error && <ErrorNote>{error}</ErrorNote>}
        <Button size="lg" onClick={save} disabled={saving}>{saving && <SeedLoader label="" size={20} />}{text.trim() ? g(gender, 'احفظ وعدي', 'احفظي وعدي') : 'بكتبها بعدين'}</Button>
      </>
    }>
      <div className="flex flex-col gap-6 pt-6">
        <div className="flex flex-col gap-2">
          <Title>{g(gender, 'لما تثبت أسبوع، كيف رح تكافئ حالك؟', 'لما تثبتي أسبوع، كيف رح تكافئي حالك؟')}</Title>
          <Lede>{g(gender, 'اكتبها بإيدك. رح نذكّرك فيها لما توصل.', 'اكتبيها بإيدك. رح نذكّرك فيها لما توصلي.')}</Lede>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="reward" className="sr-only">مكافأتك</Label>
          <Textarea id="reward" maxLength={200} value={text} onChange={(e) => setText(e.target.value)}
            placeholder="مثلًا: فطور مع أهلي برا البيت" className="min-h-24" />
          <p className="num text-end text-xs text-muted">{text.length}/200</p>
        </div>
      </div>
    </Screen>
  )
}

function LetterStep({ top, gender, userId, onSaved }: { top: ReactNode; gender: Gender; userId: string; onSaved: () => void }) {
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  async function save() {
    if (!text.trim()) return onSaved()
    setSaving(true)
    setError('')
    try {
      await saveLetterToSelf(userId, text.trim())
      onSaved()
    } catch {
      setError(NETWORK_ERROR)
      setSaving(false)
    }
  }
  return (
    <Screen top={top} footer={
      <>
        {error && <ErrorNote>{error}</ErrorNote>}
        <Button size="lg" onClick={save} disabled={saving}>{saving && <SeedLoader label="" size={20} />}{text.trim() ? 'اقفل الرسالة' : 'بكتبها بعدين'}</Button>
      </>
    }>
      <div className="flex flex-col gap-6 pt-6">
        <div className="flex flex-col gap-2">
          <Title>رسالة لنفسك</Title>
          <Lede>{g(gender, 'اكتب', 'اكتبي')} لحالك بأول ليلة من رمضان. بتضل مقفلة لهداك اليوم، وما بتظهر لحدا غيرك.</Lede>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="letter" className="sr-only">الرسالة</Label>
          <Textarea id="letter" maxLength={4000} value={text} onChange={(e) => setText(e.target.value)}
            placeholder={g(gender, 'شو بتتمنى تكون وصلت له لما يهلّ رمضان؟', 'شو بتتمني تكوني وصلتي له لما يهلّ رمضان؟')} className="min-h-48" />
        </div>
      </div>
    </Screen>
  )
}

function InstallStep({ top, gender, onDone }: { top: ReactNode; gender: Gender; onDone: () => void }) {
  const canPrompt = useSyncExternalStore(onInstallAvailability, canPromptInstall)
  const standalone = isStandalone()
  const ios = isIos()
  const skip = standalone || (!ios && !canPrompt)

  if (skip) return <SkipTo onSkip={onDone} />

  return (
    <Screen top={top} footer={
      ios ? (
        <Button size="lg" variant="outline" onClick={onDone}>بكمّل هون هالمرة</Button>
      ) : (
        <>
          <Button size="lg" onClick={async () => { await promptInstall(); onDone() }}>إضافة للشاشة الرئيسية</Button>
          <Button size="lg" variant="ghost" className="text-muted" onClick={onDone}>بعدين</Button>
        </>
      )
    }>
      <div className="flex flex-col gap-6 pt-6">
        <div className="flex flex-col gap-2">
          <Title>خلّيه قريب منك</Title>
          <Lede>
            {ios
              ? `لما يكون على شاشتك الرئيسية، بيفتح بلمسة وبتوصلك التذكيرات. بالتطبيق رح ${g(gender, 'تدخل', 'تدخلي')} مرة وحدة كمان بنفس الإيميل.`
              : 'لما يكون على شاشتك الرئيسية، بيفتح بلمسة وبيشتغل حتى بدون نت.'}
          </Lede>
        </div>
        {ios && (
          <div className="rounded-card border border-line bg-surface p-4">
            <IosInstallSteps />
          </div>
        )}
      </div>
    </Screen>
  )
}
