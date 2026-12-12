import { ArrowRight, Loader2, WifiOff } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { PathMark } from '@/components/path-mark'
import { ErrorNote, Lede, Screen, Title } from '@/components/screen'
import { Button } from '@/components/ui/button'
import { Input, Label } from '@/components/ui/input'
import { IosInstallSteps } from '@/features/onboarding/install-steps'
import { useOnline } from '@/hooks/use-online'
import { isIos, isStandalone } from '@/lib/install'
import { supabase } from '@/lib/supabase'
import { Turnstile, type TurnstileHandle } from './turnstile'

const RESEND_SECONDS = 60
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const googleEnabled = import.meta.env.VITE_GOOGLE_SIGN_IN === 'true'
// iPhone keeps the Home Screen app's sign-in separate from Safari's, so install first, then sign in once.
const iosInSafari = isIos() && !isStandalone()

function messageFor(error: { message?: string; status?: number; code?: string } | null): string {
  if (!error) return ''
  if (error.status === 429 || error.code === 'over_email_send_rate_limit')
    return 'طلبت رموز كثير ورا بعض. استنى دقيقة وجرّب كمان مرة.'
  if (error.code === 'otp_expired' || error.code === 'invalid_otp' || /token|otp|expired/i.test(error.message ?? ''))
    return 'الرمز مش صحيح أو خلصت مدته. جرّب كمان مرة أو اطلب رمز جديد.'
  if (/captcha/i.test(error.message ?? '')) return 'ما قدرنا نكمّل التحقق. حدّث الصفحة وجرّب كمان مرة.'
  return 'ما قدرنا نوصل. تأكد من الإنترنت وجرّب كمان مرة.'
}

export function SignIn({ linkError }: { linkError?: string }) {
  const online = useOnline()
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [token, setToken] = useState<string | null>(null)
  const [pending, setPending] = useState<'send' | 'verify' | 'google' | null>(null)
  const [waitingForCheck, setWaitingForCheck] = useState(false)
  const [error, setError] = useState(linkError ? 'الرابط خلصت مدته أو استُخدم قبل. اطلب رمز جديد.' : '')
  const [captchaFailed, setCaptchaFailed] = useState(false)
  const [resendIn, setResendIn] = useState(0)
  const turnstile = useRef<TurnstileHandle>(null)
  const codeInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (resendIn <= 0) return
    const t = window.setTimeout(() => setResendIn((s) => s - 1), 1000)
    return () => window.clearTimeout(t)
  }, [resendIn])

  async function sendCode(captchaToken: string) {
    setPending('send')
    setWaitingForCheck(false)
    setError('')
    const { error: e } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { captchaToken, shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/` },
    })
    turnstile.current?.reset()
    setPending(null)
    if (e) return setError(messageFor(e))
    setStep('code')
    setCode('')
    setResendIn(RESEND_SECONDS)
    window.setTimeout(() => codeInput.current?.focus(), 50)
  }

  // If the person pressed send before the invisible check finished, send as soon as it does.
  const sendWhenReady = useRef(false)
  function onToken(t: string | null) {
    setToken(t)
    if (t && sendWhenReady.current) {
      sendWhenReady.current = false
      void sendCode(t)
    }
  }

  function onSubmitEmail(e: FormEvent) {
    e.preventDefault()
    if (!EMAIL.test(email.trim())) return setError('اكتب إيميلك كامل، مثل name@example.com')
    if (token) void sendCode(token)
    else {
      sendWhenReady.current = true
      setWaitingForCheck(true)
    }
  }

  async function onSubmitCode(e: FormEvent) {
    e.preventDefault()
    const clean = code.replace(/\D/g, '')
    if (clean.length !== 6) return setError('الرمز 6 أرقام.')
    setPending('verify')
    setError('')
    const { error: err } = await supabase.auth.verifyOtp({ email: email.trim(), token: clean, type: 'email' })
    setPending(null)
    if (err) setError(messageFor(err))
    // On success the session listener moves the app on.
  }

  async function onGoogle() {
    setPending('google')
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/`, scopes: 'openid email profile' },
    })
    if (err) {
      setPending(null)
      setError(messageFor(err))
    }
  }

  const sending = pending === 'send' || waitingForCheck

  return (
    <Screen
      footer={
        <>
        {step === 'email' ? (
          <form onSubmit={onSubmitEmail} noValidate className="flex flex-col gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">إيميلك</Label>
              <Input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                dir="ltr"
                className="text-start"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(error) || undefined}
                aria-describedby={error ? 'signin-error' : undefined}
              />
            </div>
            {error && <span id="signin-error"><ErrorNote>{error}</ErrorNote></span>}
            <Button type="submit" size="lg" disabled={!online || sending || pending === 'google'}>
              {sending && <Loader2 className="animate-spin" aria-hidden />}
              {sending ? 'عم نبعت الرمز' : 'ابعتلي رمز الدخول'}
            </Button>
            {googleEnabled && (
              <Button type="button" variant="outline" size="lg" onClick={onGoogle} disabled={!online || pending !== null}>
                {pending === 'google' && <Loader2 className="animate-spin" aria-hidden />}
                الدخول بحساب Google
              </Button>
            )}
          </form>
        ) : (
          <form onSubmit={onSubmitCode} noValidate className="flex flex-col gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="code">رمز الدخول</Label>
              <Input
                ref={codeInput}
                id="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={6}
                dir="ltr"
                className="num text-center text-title tracking-[0.4em]"
                placeholder="000000"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                aria-invalid={Boolean(error) || undefined}
                aria-describedby={error ? 'code-error' : undefined}
              />
            </div>
            {error && <span id="code-error"><ErrorNote>{error}</ErrorNote></span>}
            <Button type="submit" size="lg" disabled={!online || pending === 'verify' || code.length !== 6}>
              {pending === 'verify' && <Loader2 className="animate-spin" aria-hidden />}
              ادخل
            </Button>
            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                variant="link"
                size="sm"
                className="px-0 text-sky-strong"
                disabled={resendIn > 0 || !token || sending}
                onClick={() => token && void sendCode(token)}
              >
                {resendIn > 0 ? (
                  <span>
                    رمز جديد بعد <span className="num">{resendIn}</span> ثانية
                  </span>
                ) : (
                  'ابعتلي رمز جديد'
                )}
              </Button>
              <Button
                type="button"
                variant="link"
                size="sm"
                className="px-0 text-muted"
                onClick={() => {
                  setStep('email')
                  setError('')
                }}
              >
                <ArrowRight aria-hidden />
                غيّر الإيميل
              </Button>
            </div>
          </form>
        )}
        {/* One check for both steps, so "send a new code" works without reloading. */}
        <Turnstile ref={turnstile} onToken={onToken} onError={() => setCaptchaFailed(true)} />
        {captchaFailed && <ErrorNote>ما قدرنا نحمّل خطوة التحقق. حدّث الصفحة وجرّب كمان مرة.</ErrorNote>}
        </>
      }
    >
      <div className="flex flex-1 flex-col justify-center gap-6 py-8">
        <PathMark className="max-w-64" />
        {step === 'email' ? (
          <div className="flex flex-col gap-3">
            <Title>رحلة رمضان</Title>
            <Lede>عادات صغيرة كل يوم، بتكبر معك من رجب لرمضان، ومعك مشرف من فريق سُبُل.</Lede>
            {iosInSafari && (
              <details className="group rounded-card border border-line bg-surface">
                <summary className="flex min-h-12 cursor-pointer list-none items-center px-4 text-base text-sky-strong outline-none focus-visible:ring-2 focus-visible:ring-sky-strong rounded-card">
                  على الآيفون؟ ضيفه للشاشة الرئيسية أول
                </summary>
                <div className="flex flex-col gap-3 border-t border-line p-4">
                  <IosInstallSteps />
                  <p className="text-sm text-muted">بعدها ادخل من التطبيق نفسه، عشان يضل دخولك محفوظ وتوصلك التذكيرات.</p>
                </div>
              </details>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <Title>شيّك على إيميلك</Title>
            <Lede>
              بعتنالك رمز من 6 أرقام على{' '}
              <bdi dir="ltr" className="text-text">
                {email.trim()}
              </bdi>
              . اكتبه تحت، أو افتح الرابط اللي بالإيميل من نفس الجهاز.
            </Lede>
          </div>
        )}
      </div>
      {!online && (
        <p role="status" className="mb-2 flex items-center gap-2 rounded-card border border-dashed border-line bg-surface p-4 text-sm text-muted">
          <WifiOff aria-hidden className="size-4 shrink-0" />
          الدخول بحتاج إنترنت. أول ما يرجع النت، كمّل من هون.
        </p>
      )}
    </Screen>
  )
}
