import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearLocalPreviewDate, isValidPreviewDate, previewDay, setLocalPreviewDate } from './preview-date'

const storage = new Map<string, string>()

beforeEach(() => {
  storage.clear()
  vi.stubEnv('MODE', 'preview')
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    },
  })
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('local preview date validation', () => {
  it('accepts a real ISO calendar day', () => {
    expect(isValidPreviewDate('2027-02-08')).toBe(true)
    expect(isValidPreviewDate('2028-02-29')).toBe(true)
  })

  it('rejects malformed or impossible dates', () => {
    expect(isValidPreviewDate('2027-2-08')).toBe(false)
    expect(isValidPreviewDate('2027-02-29')).toBe(false)
    expect(isValidPreviewDate('not-a-date')).toBe(false)
  })

  it('uses the local override for previews and returns to the real day when cleared', () => {
    const now = new Date('2027-01-15T12:00:00Z')
    setLocalPreviewDate('2027-02-08')
    expect(previewDay('UTC', now)).toBe('2027-02-08')

    clearLocalPreviewDate()
    expect(previewDay('UTC', now)).toBe('2027-01-15')
  })

  it('allows overrides in development mode', () => {
    vi.stubEnv('MODE', 'development')
    setLocalPreviewDate('2027-02-08')

    expect(previewDay('UTC', new Date('2027-01-15T12:00:00Z'))).toBe('2027-02-08')
  })

  it('ignores and rejects date overrides in production mode', () => {
    const now = new Date('2027-01-15T12:00:00Z')
    vi.stubEnv('MODE', 'production')

    expect(previewDay('UTC', now)).toBe('2027-01-15')
    expect(() => setLocalPreviewDate('2027-02-08')).toThrow('only available in development and preview builds')
    expect(() => clearLocalPreviewDate()).toThrow('only available in development and preview builds')
  })
})
