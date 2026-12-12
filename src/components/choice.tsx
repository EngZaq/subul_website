import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Large single-choice rows (radio semantics). Tapping one answers; no extra confirm needed. */
export function ChoiceList<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { value: T; label: ReactNode; hint?: ReactNode }[]
  value: T | undefined
  onChange: (v: T) => void
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-col gap-2">
      {options.map((o) => {
        const selected = o.value === value
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className={cn(
              'flex min-h-14 w-full items-center gap-3 rounded-card border bg-surface px-4 py-3 text-start transition-[border-color,background-color] duration-150 ease-calm outline-none focus-visible:ring-2 focus-visible:ring-sky-strong active:bg-paper',
              selected ? 'border-ink' : 'border-line',
            )}
          >
            <span className="flex flex-1 flex-col">
              <span className="text-base text-text">{o.label}</span>
              {o.hint && <span className="text-sm text-muted">{o.hint}</span>}
            </span>
            <span
              aria-hidden
              className={cn(
                'flex size-6 shrink-0 items-center justify-center rounded-pill border transition-colors duration-150',
                selected ? 'border-ink bg-ink text-paper' : 'border-line',
              )}
            >
              {selected && <Check className="size-4" strokeWidth={2.5} />}
            </span>
          </button>
        )
      })}
    </div>
  )
}
