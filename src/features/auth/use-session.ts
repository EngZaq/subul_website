import { isAuthRetryableFetchError } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export type SessionState =
  | { status: 'loading' }
  | { status: 'signed-out'; linkError?: string }
  | { status: 'signed-in'; userId: string }

/** Strip anything auth left in the address bar (tokens, error codes). CLAUDE.md rule 11. */
function cleanAuthFromUrl(): string | undefined {
  const { hash, search, pathname } = window.location
  const params = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash)
  const query = new URLSearchParams(search)
  const hasAuth = ['access_token', 'refresh_token', 'error', 'error_code', 'code', 'token_hash'].some(
    (k) => params.has(k) || query.has(k),
  )
  if (!hasAuth) return undefined
  const error = params.get('error_code') ?? query.get('error_code') ?? params.get('error') ?? undefined
  window.history.replaceState(null, '', pathname)
  return error ?? undefined
}

/** The last signed-in account on this device, so the app still opens offline when a token can't refresh. */
const LAST_USER = 'subul:last-user'

export function useSession(): SessionState {
  const [state, setState] = useState<SessionState>({ status: 'loading' })

  useEffect(() => {
    let linkError: string | undefined
    // supabase-js reads the tokens from the URL first (detectSessionInUrl); then we clear it.
    supabase.auth.getSession().then(({ data, error }) => {
      linkError = cleanAuthFromUrl()
      const offlineUser = !data.session && error && isAuthRetryableFetchError(error) ? localStorage.getItem(LAST_USER) : null
      const userId = data.session?.user.id ?? offlineUser
      setState(userId ? { status: 'signed-in', userId } : { status: 'signed-out', linkError })
    })
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      cleanAuthFromUrl()
      if (session) {
        localStorage.setItem(LAST_USER, session.user.id)
        setState({ status: 'signed-in', userId: session.user.id })
      } else if (event === 'SIGNED_OUT') {
        localStorage.removeItem(LAST_USER)
        setState({ status: 'signed-out', linkError })
      }
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return state
}
