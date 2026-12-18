import { useContext, type ReactNode } from 'react'
import { AccountMenuContext } from './account-menu-context'
import { cn } from '@/lib/utils'

/**
 * One phone screen: content from the top, the main action pinned to the bottom third (DESIGN.md),
 * with safe-area padding for notches and the home indicator. On wider screens (tablet, desktop) the same
 * screen sits in a centred 480px column on the paper background: one codebase, mobile first.
 */
export function Screen({
  children,
  footer,
  top,
  className,
}: {
  children: ReactNode
  footer?: ReactNode
  top?: ReactNode
  className?: string
}) {
  const accountMenu = useContext(AccountMenuContext)
  return (
    <main
      className={cn(
        'mx-auto flex min-h-dvh w-full max-w-[30rem] flex-col px-4 pt-[max(env(safe-area-inset-top),1rem)] md:pt-12 pb-[max(env(safe-area-inset-bottom),1rem)]',
        className,
      )}
    >
      {accountMenu ? (
        <div className="flex min-h-12 items-center justify-between gap-2">
          {top && <div className="min-w-0 flex-1">{top}</div>}
          {accountMenu}
        </div>
      ) : top}
      <div className="flex flex-1 flex-col">{children}</div>
      {footer && <div className="sticky bottom-0 flex flex-col gap-3 bg-paper pt-4 pb-2">{footer}</div>}
    </main>
  )
}

export function Title({ children, className }: { children: ReactNode; className?: string }) {
  return <h1 className={cn('font-display text-display text-balance text-ink', className)}>{children}</h1>
}

export function Lede({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('text-base text-pretty text-muted', className)}>{children}</p>
}

/** A calm inline error: never red for the person's own misses, only for real failures. */
export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-input border border-danger/40 bg-surface px-4 py-3 text-sm text-danger">
      {children}
    </p>
  )
}
