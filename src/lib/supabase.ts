import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

/**
 * The single Supabase client. Only the public URL and publishable key reach the browser
 * (CLAUDE.md security rule 2). Every permission is enforced by RLS in the database.
 */
const url = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

// Keep full secret markers out of the browser bundle while preserving the rejection check.
function includesKeyMarker(value: string, first: string, second: string, trailingSeparator = false) {
  let index = value.indexOf(first)
  while (index !== -1) {
    const secondStart = index + first.length + 1
    const secondEnd = secondStart + second.length
    if (
      value[index + first.length] === '_' &&
      value.slice(secondStart, secondEnd) === second &&
      (!trailingSeparator || value[secondEnd] === '_')
    ) {
      return true
    }
    index = value.indexOf(first, index + 1)
  }
  return false
}

if (!url || !publishableKey) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY (see .env.example)')
}
if (
  includesKeyMarker(publishableKey, 'service', 'role') ||
  includesKeyMarker(publishableKey, 'sb', 'secret', true)
) {
  throw new Error('A secret key was given as the publishable key. Never ship secrets to the browser.')
}

export const supabase = createClient<Database>(url, publishableKey, {
  auth: {
    flowType: 'implicit', // SPA, settled in CLAUDE.md
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})
