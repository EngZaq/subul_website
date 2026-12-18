import { describe, expect, it } from 'vitest'
import { landingPath, mayStayOn, signedOutPath, wardPath, wardSlugFromPath } from './paths'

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

describe('role landing', () => {
  it('lands each role on its own home', () => {
    expect(landingPath('admin')).toBe('/admin')
    expect(landingPath('mentor')).toBe('/mentor')
    expect(landingPath('participant')).toBe('/today')
  })

  it('lets staff reach every screen their menu offers, and keeps participants out of staff screens', () => {
    for (const p of ['/admin', '/mentor', '/today']) expect(mayStayOn('admin', p)).toBe(true)
    expect(mayStayOn('mentor', '/today')).toBe(true)
    expect(mayStayOn('mentor', '/admin')).toBe(false)
    expect(mayStayOn('participant', '/admin')).toBe(false)
    expect(mayStayOn('participant', '/mentor')).toBe(false)
    expect(mayStayOn('participant', '/stumble')).toBe(true)
    expect(mayStayOn('participant', '/start')).toBe(false)
  })
})
