import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

/**
 * The single Supabase client. Only the public URL and publishable key reach the browser
 * (CLAUDE.md security rule 2). Every permission is enforced by RLS in the database.
 */
const url = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !publishableKey) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY (see .env.example)')
}
if (/service_role|sb_secret_/.test(publishableKey)) {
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
