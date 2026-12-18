import { cn } from '@/lib/utils'
import { ramadanCountdown } from '@/lib/ramadan-countdown'

export function RamadanCountdown({ days, className }: { days: number; className?: string }) {
  const countdown = ramadanCountdown(days)
  return (
    <p className={cn('text-sm text-muted', className)}>
      {'message' in countdown ? (
        countdown.message
      ) : (
        <>
          {countdown.before} <span className="num text-ink">{countdown.count}</span> {countdown.after}
        </>
      )}
    </p>
  )
}
