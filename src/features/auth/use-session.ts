import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export type SessionState =
  | { status: 'loading' }
  | { status: 'signed-out'; linkError?: string }
  | { status: 'signed-in'; session: Session }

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

export function useSession(): SessionState {
  const [state, setState] = useState<SessionState>({ status: 'loading' })

  useEffect(() => {
    let linkError: string | undefined
    // supabase-js reads the tokens from the URL first (detectSessionInUrl); then we clear it.
    supabase.auth.getSession().then(({ data }) => {
      linkError = cleanAuthFromUrl()
      setState(data.session ? { status: 'signed-in', session: data.session } : { status: 'signed-out', linkError })
    })
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      cleanAuthFromUrl()
      setState(session ? { status: 'signed-in', session } : { status: 'signed-out', linkError })
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return state
}
