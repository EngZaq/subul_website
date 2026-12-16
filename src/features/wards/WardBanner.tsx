import { ArrowLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import { linkTo, wardPath } from '@/app/router'
import { ErrorNote } from '@/components/screen'
import { getCurrentWard, type Ward } from '@/lib/data'

export function WardBanner() {
  const [ward, setWard] = useState<Ward | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let alive = true
    void getCurrentWard().then(
      (currentWard) => {
        if (alive) setWard(currentWard)
      },
      () => {
        if (alive) setError(true)
      },
    ).finally(() => {
      if (alive) setLoading(false)
    })
    return () => {
      alive = false
    }
  }, [])

  if (loading) {
    return <div aria-busy="true" aria-label="عم نحمّل ورد اليوم" className="h-20 animate-pulse rounded-card bg-surface" />
  }
  if (error) return <ErrorNote>ما قدرنا نجيب ورد اليوم.</ErrorNote>
  if (!ward) return null

  return (
    <a
      {...linkTo(wardPath(ward.slug))}
      aria-label={`ورد اليوم: ${ward.title}`}
      className="flex min-h-20 items-center justify-between gap-3 rounded-card border border-line bg-surface p-4 text-start outline-none focus-visible:ring-2 focus-visible:ring-sky-strong"
    >
      <span className="flex min-w-0 flex-col gap-1">
        <span className="text-sm text-muted">ورد اليوم</span>
        <span className="truncate text-base text-ink">{ward.title}</span>
      </span>
      <ArrowLeft aria-hidden className="size-5 shrink-0 text-sky-strong" />
    </a>
  )
}
