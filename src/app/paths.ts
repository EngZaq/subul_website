/** Public ward slugs are content identifiers; personal identifiers are never routed. */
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
export type WardPath = `/w/${string}`
export type AppPath = (typeof PATHS)[keyof typeof PATHS] | WardPath

const WARD_PATH = /^\/w\/([a-z0-9]+(?:-[a-z0-9]+)*)$/

export function wardSlugFromPath(path: string): string | null {
  return WARD_PATH.exec(path)?.[1] ?? null
}

export function wardPath(slug: string): WardPath {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Invalid ward slug')
  return `/w/${slug}`
}

/** Signed out: the welcome page at /, sign-in at /start (the installed app skips the welcome page). */
export function signedOutPath(path: string, standalone: boolean): AppPath {
  if (path === PATHS.privacy) return path
  const slug = wardSlugFromPath(path)
  if (slug) return wardPath(slug)
  if (path === PATHS.start || path === PATHS.mentor || path === PATHS.admin) return PATHS.start
  return standalone ? PATHS.start : PATHS.welcome
}

