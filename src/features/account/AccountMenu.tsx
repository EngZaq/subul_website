import { useEffect, useId, useRef, useState, type MouseEvent } from 'react'
import { UserRound } from 'lucide-react'
import { linkTo, PATHS, type AppPath } from '@/app/router'
import { Button } from '@/components/ui/button'
import type { Profile } from '@/lib/data'

type Role = Profile['role']

export function AccountMenu({ role, onSignOut, onInstall }: { role: Role; onSignOut: () => Promise<void>; onInstall?: () => void }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const button = useRef<HTMLButtonElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const panelId = useId()

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      setOpen(false)
      button.current?.focus()
    }
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open])

  const closeAfterNavigation = (event: MouseEvent<HTMLAnchorElement>, path: AppPath) => {
    linkTo(path).onClick(event)
    setOpen(false)
  }

  async function signOut() {
    setBusy(true)
    setError('')
    try {
      await onSignOut()
    } catch {
      setBusy(false)
      setError('ما قدرنا نسجّل خروجك. جرّب كمان مرة.')
    }
  }

  return (
    <div ref={root} className="relative shrink-0">
      <Button
        ref={button}
        type="button"
        variant="ghost"
        size="icon"
        aria-label="حسابي"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <UserRound aria-hidden className="size-5" />
      </Button>
      <nav
        id={panelId}
        hidden={!open}
        aria-label="قائمة حسابي"
        className="absolute end-0 top-full z-50 mt-1 flex w-56 flex-col gap-1 rounded-card border border-line bg-surface p-2"
      >
          <a
            href={PATHS.today}
            onClick={(event) => closeAfterNavigation(event, PATHS.today)}
            className="flex min-h-12 items-center rounded-input px-3 text-base text-text outline-none hover:bg-paper focus-visible:ring-2 focus-visible:ring-sky-strong"
          >
            يومي
          </a>
          {role === 'admin' && (
            <a
              href={PATHS.admin}
              onClick={(event) => closeAfterNavigation(event, PATHS.admin)}
              className="flex min-h-12 items-center rounded-input px-3 text-base text-text outline-none hover:bg-paper focus-visible:ring-2 focus-visible:ring-sky-strong"
            >
              الإدارة
            </a>
          )}
          {(role === 'mentor' || role === 'admin') && (
            <a
              href={PATHS.mentor}
              onClick={(event) => closeAfterNavigation(event, PATHS.mentor)}
              className="flex min-h-12 items-center rounded-input px-3 text-base text-text outline-none hover:bg-paper focus-visible:ring-2 focus-visible:ring-sky-strong"
            >
              مجموعتي
            </a>
          )}
          <a
            href={PATHS.privacy}
            onClick={(event) => closeAfterNavigation(event, PATHS.privacy)}
            className="flex min-h-12 items-center rounded-input px-3 text-base text-text outline-none hover:bg-paper focus-visible:ring-2 focus-visible:ring-sky-strong"
          >
            الخصوصية
          </a>
          <a
            href={`${PATHS.privacy}#delete`}
            className="flex min-h-12 items-center rounded-input px-3 text-base text-text outline-none hover:bg-paper focus-visible:ring-2 focus-visible:ring-sky-strong"
          >
            حذف الحساب
          </a>
          {onInstall && (
            <button
              type="button"
              onClick={() => { setOpen(false); onInstall() }}
              className="flex min-h-12 items-center rounded-input px-3 text-start text-base text-text outline-none hover:bg-paper focus-visible:ring-2 focus-visible:ring-sky-strong"
            >
              ثبّت التطبيق
            </button>
          )}
          {error && <p role="alert" className="px-3 py-2 text-sm text-danger">{error}</p>}
          <button
            type="button"
            disabled={busy}
            onClick={() => void signOut()}
            className="flex min-h-12 items-center rounded-input px-3 text-start text-base text-text outline-none hover:bg-paper focus-visible:ring-2 focus-visible:ring-sky-strong disabled:opacity-50"
          >
            تسجيل الخروج
          </button>
      </nav>
    </div>
  )
}
