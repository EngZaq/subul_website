import { describe, expect, it } from 'vitest'
import { signedOutPath } from './paths'

describe('signedOutPath', () => {
  it('shows the welcome page at / and keeps /start and /privacy', () => {
    expect(signedOutPath('/', false)).toBe('/')
    expect(signedOutPath('/start', false)).toBe('/start')
    expect(signedOutPath('/privacy', false)).toBe('/privacy')
    expect(signedOutPath('/mentor', false)).toBe('/start')
    expect(signedOutPath('/admin', false)).toBe('/start')
  })
  it('sends old or unknown paths to the welcome page', () => {
    expect(signedOutPath('/today', false)).toBe('/')
    expect(signedOutPath('/onboarding', false)).toBe('/')
  })
  it('skips the welcome page in the installed app', () => {
    expect(signedOutPath('/', true)).toBe('/start')
    expect(signedOutPath('/today', true)).toBe('/start')
  })
})
