import type { Gender } from './data'

/**
 * Brothers and sisters both use the app. Prefer wording that reads naturally for both (first person,
 * "we", nouns). When a sentence must address the person directly, pick the form by their profile.
 * Before the profile exists (sign-in, the profile step), only neutral wording is allowed.
 */
export const g = (gender: Gender, masculine: string, feminine: string) => (gender === 'female' ? feminine : masculine)
