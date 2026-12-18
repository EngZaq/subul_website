import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'

export function ServiceWorkerUpdateNotice() {
  const [updatePending, setUpdatePending] = useState(false)
  useEffect(() => {
    const showNotice = () => setUpdatePending(true)
    window.addEventListener('subul:sw-update-available', showNotice)
    if (document.documentElement.dataset.swUpdateAvailable === 'true') showNotice()
    return () => window.removeEventListener('subul:sw-update-available', showNotice)
  }, [])

  if (!updatePending) return null

  const requestReload = () => window.dispatchEvent(new Event('subul:reload-for-update'))

  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-0 z-[120] flex min-h-14 items-center justify-between gap-3 border-t border-line bg-surface px-4 py-2 shadow-lg"
    >
      <p className="text-sm text-text">في نسخة جديدة من الموقع</p>
      <Button type="button" size="sm" variant="outline" onClick={requestReload}>
        حدّث
      </Button>
    </div>
  )
}
