import { clear } from 'idb-keyval'
import { useState } from 'react'
import { ErrorNote } from '@/components/screen'
import { Button } from '@/components/ui/button'
import { deleteMyAccount } from '@/lib/data'

/** Two steps: the first tap only asks, the second deletes. */
export function DeleteAccount() {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function remove() {
    setBusy(true)
    setFailed(false)
    try {
      await deleteMyAccount()
    } catch {
      setFailed(true)
      setBusy(false)
      return
    }
    // The account is gone: forget this device's copy too, then start over signed out.
    await clear().catch(() => {})
    localStorage.clear()
    window.location.replace('/start')
  }

  if (!confirming)
    return (
      <Button variant="outline" size="lg" onClick={() => setConfirming(true)}>
        احذف حسابي
      </Button>
    )
  return (
    <div className="flex flex-col gap-3">
      <p role="alert" className="text-base text-text">متأكدين من الحذف؟ ما في رجعة بعده.</p>
      {failed && <ErrorNote>ما قدرنا نحذف الحساب. تأكدوا من النت وجرّبوا كمان مرة.</ErrorNote>}
      <Button size="lg" disabled={busy} onClick={() => void remove()}>
        نعم، احذف حسابي
      </Button>
      <Button variant="ghost" size="lg" disabled={busy} onClick={() => setConfirming(false)}>
        تراجع
      </Button>
    </div>
  )
}
