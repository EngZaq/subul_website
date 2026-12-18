import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { localDay } from './time'

const storage = new Map<string, string>()
const sourceStart = vi.fn()
const contextCreated = vi.fn()
let sound: typeof import('./sound')

class FakeAudioContext {
  state: AudioContextState = 'suspended'
  destination = {}
  resume = vi.fn(async () => {
    this.state = 'running'
  })
  decodeAudioData = vi.fn(async () => ({} as AudioBuffer))
  createBufferSource = vi.fn(() => ({
    buffer: null,
    connect: vi.fn(),
    start: sourceStart,
  }) as unknown as AudioBufferSourceNode)
  createGain = vi.fn(() => ({
    gain: { value: 0 },
    connect: vi.fn(),
  }) as unknown as GainNode)

  constructor() {
    contextCreated()
  }
}

beforeEach(async () => {
  storage.clear()
  sourceStart.mockClear()
  contextCreated.mockClear()
  const target = Object.assign(new EventTarget(), {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    },
  })
  vi.stubGlobal('window', target)
  vi.stubGlobal('document', { hidden: false })
  vi.stubGlobal('navigator', { audioSession: { type: 'auto' } })
  vi.stubGlobal('AudioContext', FakeAudioContext)
  vi.stubGlobal('fetch', vi.fn(async () => ({
    status: 200,
    ok: true,
    arrayBuffer: async () => new ArrayBuffer(8),
  })))
  vi.resetModules()
  sound = await import('./sound')
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('sound preferences and playback', () => {
  it('defaults to on and persists the toggle', () => {
    expect(sound.getSoundEnabled()).toBe(true)
    sound.setSoundEnabled(false)
    expect(storage.get('subul:sound')).toBe('off')
    expect(sound.getSoundEnabled()).toBe(false)
    sound.setSoundEnabled(true)
    expect(storage.get('subul:sound')).toBe('on')
  })

  it('plays each voice at most once per local day after a user gesture', async () => {
    const voice = sound.play('taqabbal')
    expect(contextCreated).not.toHaveBeenCalled()
    window.dispatchEvent(new Event('pointerdown'))
    await voice
    await sound.play('taqabbal')

    expect(contextCreated).toHaveBeenCalledTimes(1)
    expect(sourceStart).toHaveBeenCalledTimes(1)
    expect(storage.get(`subul:sound:voice:taqabbal:${localDay()}`)).toBe('1')
    expect((navigator as Navigator & { audioSession?: { type: string } }).audioSession?.type).toBe('ambient')
  })

  it('drops queued sounds that wait more than 1.5 seconds for the first gesture', async () => {
    vi.useFakeTimers()
    const queuedSound = sound.play('return')

    await vi.advanceTimersByTimeAsync(1501)
    window.dispatchEvent(new Event('pointerdown'))
    await queuedSound

    expect(fetch).not.toHaveBeenCalled()
    expect(sourceStart).not.toHaveBeenCalled()
  })

  it('silently ignores a missing sound file', async () => {
    const fetchMock = vi.mocked(fetch)
    fetchMock.mockResolvedValueOnce({ status: 404, ok: false } as Response)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})

    window.dispatchEvent(new Event('pointerdown'))
    await sound.play('bead')

    expect(sourceStart).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
  })

  it('does not limit effect sounds and stays quiet while the document is hidden', async () => {
    window.dispatchEvent(new Event('pointerdown'))
    await sound.play('bead')
    await sound.play('bead')
    expect(sourceStart).toHaveBeenCalledTimes(2)

    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    await sound.play('leaf')
    expect(sourceStart).toHaveBeenCalledTimes(2)
  })
})
