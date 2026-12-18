import { useState, useSyncExternalStore } from 'react'
import { Screen, Lede, Title } from '@/components/screen'
import { Button } from '@/components/ui/button'
import { AndroidMenuSteps, IosInstallSteps } from '@/features/onboarding/install-steps'
import { canPromptInstall, currentPlatform, onInstallAvailability, promptInstall, recordInstallSkip } from '@/lib/install'
import type { ReactNode } from 'react'

/** Whether the guide has anything to show on this device (never when already installed, nor on desktop). */
export const installGuideApplies = () => {
  const p = currentPlatform()
  return p !== 'standalone' && p !== 'other'
}

export function InstallGuide({ top, onDone, skippable = true }: { top?: ReactNode; onDone: () => void; skippable?: boolean }) {
  const canPrompt = useSyncExternalStore(onInstallAvailability, canPromptInstall)
  const platform = currentPlatform()
  const [copied, setCopied] = useState(false)

  const later = () => {
    if (skippable) recordInstallSkip()
    onDone()
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  let body: ReactNode
  let primary: ReactNode = null
  if (platform === 'ios-safari') {
    body = <IosInstallSteps />
  } else if (platform === 'ios-inapp' || platform === 'ios-browser' || platform === 'android-inapp') {
    body = (
      <div className="flex flex-col gap-3">
        <p className="text-base text-text">
          {platform === 'android-inapp' ? 'افتح الرابط بـ Chrome، وبعدين اتبع الخطوات' : 'افتح الرابط بـ Safari، وبعدين اتبع الخطوات'}
        </p>
        <Button variant="outline" size="lg" onClick={copyLink}>{copied ? 'تم النسخ' : 'انسخ الرابط'}</Button>
        <span role="status" className="sr-only">{copied ? 'تم النسخ' : ''}</span>
      </div>
    )
  } else {
    // Android Chrome: the browser's own offer when it fires, the menu steps when it never does.
    if (canPrompt) {
      body = null
      primary = <Button size="lg" onClick={async () => { if (await promptInstall()) onDone() }}>ثبّت التطبيق</Button>
    } else body = <AndroidMenuSteps />
  }

  return (
    <Screen top={top} footer={
      <>
        {primary}
        <Button size="lg" variant="ghost" className="text-muted" onClick={later}>لاحقًا</Button>
      </>
    }>
      <div className="flex flex-col gap-6 pt-6">
        <div className="flex flex-col gap-2">
          <Title>خلّي رحلتك على شاشتك</Title>
          <Lede>عشان يوصلك التذكير، ويفتح معك بكبسة.</Lede>
        </div>
        {body && <div className="rounded-card border border-line bg-surface p-4">{body}</div>}
      </div>
    </Screen>
  )
}
