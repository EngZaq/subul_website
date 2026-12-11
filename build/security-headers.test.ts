import { describe, expect, it } from 'vitest'
import { analyticsEnabled, contentSecurityPolicy, headersFile } from './security-headers'

const base = { supabaseUrl: 'https://abcd.supabase.co', beaconToken: 'public-token' }

describe('security headers', () => {
  it('loads analytics in production only', () => {
    expect(analyticsEnabled({ ...base, mode: 'production' })).toBe(true)
    expect(analyticsEnabled({ ...base, mode: 'preview' })).toBe(false)
    expect(analyticsEnabled({ ...base, mode: 'production', beaconToken: undefined })).toBe(false)
  })

  it('keeps analytics domains out of the preview CSP, even with a token', () => {
    const csp = contentSecurityPolicy({ ...base, mode: 'preview' })
    expect(csp).not.toContain('cloudflareinsights.com')
  })

  it('adds exactly the two analytics origins in production', () => {
    const csp = contentSecurityPolicy({ ...base, mode: 'production' })
    expect(csp).toContain("script-src 'self' https://challenges.cloudflare.com https://static.cloudflareinsights.com;")
    expect(csp).toContain(
      "connect-src 'self' https://abcd.supabase.co wss://abcd.supabase.co https://cloudflareinsights.com;",
    )
  })

  it.each(['production', 'preview'])('never allows unsafe sources or wildcards (%s)', (mode) => {
    const csp = contentSecurityPolicy({ ...base, mode })
    expect(csp).not.toMatch(/unsafe-|\*/)
    expect(csp).toContain("style-src 'self';")
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).toContain('upgrade-insecure-requests')
  })

  it('refuses to build without a Supabase URL', () => {
    expect(() => contentSecurityPolicy({ ...base, supabaseUrl: undefined, mode: 'production' })).toThrow()
  })

  it('caches hashed assets forever and the service worker never', () => {
    const file = headersFile({ ...base, mode: 'preview' })
    expect(file).toMatch(/\/assets\/\*\n {2}Cache-Control: public, max-age=31536000, immutable/)
    expect(file).toMatch(/\/sw\.js\n {2}Cache-Control: no-cache/)
  })
})
