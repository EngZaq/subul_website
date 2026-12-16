/** Fixed paths only (CLAUDE.md rule 11): never identifiers or personal data. Pure, so it is unit-tested. */
export const PATHS = {
  welcome: '/', // public welcome page (signed out)
  start: '/start', // sign-in
  privacy: '/privacy',
  onboarding: '/onboarding',
  today: '/today',
  stumble: '/stumble', // «إذا تعثّرت»
  mentor: '/mentor',
  admin: '/admin',
} as const
export type AppPath = (typeof PATHS)[keyof typeof PATHS]

/** Signed out: the welcome page at /, sign-in at /start (the installed app skips the welcome page). */
export function signedOutPath(path: string, standalone: boolean): AppPath {
  if (path === PATHS.privacy) return path
  if (path === PATHS.start || path === PATHS.mentor || path === PATHS.admin) return PATHS.start
  return standalone ? PATHS.start : PATHS.welcome
}

