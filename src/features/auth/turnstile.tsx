import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'

/**
 * Cloudflare Turnstile, loaded as an external script (allowed by the CSP: challenges.cloudflare.com).
 * "interaction-only": invisible unless Cloudflare needs the person to tap.
 * A token is single-use: call reset() after each attempt.
 */
interface TurnstileApi {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string
  reset: (id: string) => void
  remove: (id: string) => void
}
declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let loading: Promise<TurnstileApi> | null = null

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = SRC
    s.async = true
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile missing')))
    s.onerror = () => {
      loading = null
      reject(new Error('turnstile failed to load'))
    }
    document.head.appendChild(s)
  })
  return loading
}

export interface TurnstileHandle {
  reset: () => void
}

export function Turnstile({
  onToken,
  onError,
  ref,
}: {
  onToken: (token: string | null) => void
  onError: () => void
  ref?: Ref<TurnstileHandle>
}) {
  const box = useRef<HTMLDivElement>(null)
  const id = useRef<string | null>(null)
  const callbacks = useRef({ onToken, onError })
  useEffect(() => {
    callbacks.current = { onToken, onError }
  })

  useImperativeHandle(ref, () => ({
    reset: () => {
      callbacks.current.onToken(null)
      if (id.current && window.turnstile) window.turnstile.reset(id.current)
    },
  }))

  useEffect(() => {
    let cancelled = false
    loadTurnstile()
      .then((t) => {
        if (cancelled || !box.current) return
        id.current = t.render(box.current, {
          sitekey: import.meta.env.VITE_TURNSTILE_SITE_KEY,
          appearance: 'interaction-only',
          language: 'ar',
          theme: 'auto',
          size: 'flexible',
          callback: (token: string) => callbacks.current.onToken(token),
          'expired-callback': () => callbacks.current.onToken(null),
          'error-callback': () => callbacks.current.onError(),
        })
      })
      .catch(() => callbacks.current.onError())
    return () => {
      cancelled = true
      if (id.current && window.turnstile) window.turnstile.remove(id.current)
      id.current = null
    }
  }, [])

  return <div ref={box} className="empty:hidden" />
}
