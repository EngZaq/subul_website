/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY: string
  readonly VITE_TURNSTILE_SITE_KEY: string
  readonly VITE_CF_BEACON_TOKEN?: string
  /** "true" once the Google provider is configured for this environment. */
  readonly VITE_GOOGLE_SIGN_IN?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
