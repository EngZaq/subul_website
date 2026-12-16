import { describe, expect, it } from 'vitest'
import { signedOutPath, wardPath, wardSlugFromPath } from './paths'

describe('shared ward paths', () => {
  it('accepts public slug routes without allowing arbitrary path content', () => {
    expect(wardPath('evening-ward')).toBe('/w/evening-ward')
    expect(wardSlugFromPath('/w/evening-ward')).toBe('evening-ward')
    expect(wardSlugFromPath('/w/name%2Femail')).toBeNull()
    expect(wardSlugFromPath('/w/../admin')).toBeNull()
  })

  it('keeps a ward route public while signed out', () => {
    expect(signedOutPath('/w/evening-ward', false)).toBe('/w/evening-ward')
  })
})
