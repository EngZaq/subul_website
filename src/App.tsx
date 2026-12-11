import { WifiOff } from 'lucide-react'
import { useOnline } from '@/hooks/use-online'

export function App() {
  const online = useOnline()
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <div className="flex flex-1 flex-col justify-center gap-2">
        <h1 className="font-display text-display text-ink">سُبُل</h1>
        <p className="text-title text-muted">رحلة رمضان</p>
      </div>
      {!online && (
        <p role="status" className="mb-6 flex items-center gap-2 rounded-card border border-dashed border-line bg-surface p-4 text-sm text-muted">
          <WifiOff aria-hidden className="size-4 shrink-0" />
          بدون إنترنت حاليًا، والتطبيق شغّال.
        </p>
      )}
    </main>
  )
}
