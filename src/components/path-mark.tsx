import { cn } from '@/lib/utils'

/**
 * Subul's mark for the journey: a path (سبيل) winding up through three gentle turns to a small sprout.
 * The path is sky (decoration only), the sprout is growth. Draws itself once; reduced motion just shows it.
 */
export function PathMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 120" aria-hidden className={cn('path-mark h-auto w-full -scale-x-100', className)} fill="none">
      <path
        className="path-mark__road"
        d="M8 108 C 48 108, 52 76, 92 76 S 132 92, 156 64 S 188 24, 214 28"
        stroke="var(--sky)"
        strokeWidth="3"
        strokeLinecap="round"
        pathLength={1}
      />
      <path
        className="path-mark__trail"
        d="M8 116 C 60 116, 70 90, 108 88"
        stroke="var(--line)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="2 7"
      />
      <g className="path-mark__sprout">
        <path d="M214 28 V 12" stroke="var(--growth)" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M214 18 C 214 10, 222 6, 228 6 C 228 14, 222 18, 214 18 Z" fill="var(--growth)" />
        <path d="M214 22 C 214 15, 207 12, 202 12 C 202 19, 207 22, 214 22 Z" fill="var(--growth)" opacity="0.7" />
      </g>
      <circle cx="214" cy="28" r="4" fill="var(--surface)" stroke="var(--ink)" strokeWidth="2" />
    </svg>
  )
}
