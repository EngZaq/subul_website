import { deviceTimeZone, localDay } from './time'

export type SoundId =
  | 'drop'
  | 'bead'
  | 'leaf'
  | 'rain'
  | 'birds'
  | 'paper'
  | 'step'
  | 'share'
  | 'taqabbal'
  | 'barak'
  | 'mashallah'
  | 'thabbit'
  | 'return'
  | 'yeenak'

const SOUND_KEY = 'subul:sound'
const MAX_QUEUE_AGE_MS = 1500
const VOICES = new Set<SoundId>(['taqabbal', 'barak', 'mashallah', 'thabbit', 'return', 'yeenak'])
const buffers = new Map<string, Promise<AudioBuffer | null>>()
const pendingVoices = new Set<string>()
const queued: { id: SoundId; queuedAt: number; resolve: () => void }[] = []

let audioContext: AudioContext | null = null
let resumeWarningShown = false

export function getSoundEnabled(): boolean {
  return typeof window === 'undefined' || window.localStorage.getItem(SOUND_KEY) !== 'off'
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(SOUND_KEY, enabled ? 'on' : 'off')
  if (!enabled) {
    for (const item of queued.splice(0)) item.resolve()
  }
}

function createAudioContext(): AudioContext | null {
  if (audioContext) return audioContext
  if (typeof AudioContext === 'undefined') return null

  try {
    audioContext = new AudioContext()
    const audioSession = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
    if (audioSession) audioSession.type = 'ambient'
    return audioContext
  } catch (error) {
    if (!resumeWarningShown) {
      console.warn('Could not initialize sound playback.', error)
      resumeWarningShown = true
    }
    return null
  }
}

function fileId(id: SoundId): string {
  return id === 'drop' ? `drop-${Math.floor(Math.random() * 3) + 1}` : id
}

function loadBuffer(id: string, context: AudioContext): Promise<AudioBuffer | null> {
  const cached = buffers.get(id)
  if (cached) return cached

  const loading = fetch(`/sounds/${id}.mp3`).then(async (response) => {
    if (response.status === 404) return null
    if (!response.ok) {
      console.warn(`Could not load sound ${id}: HTTP ${response.status}`)
      return null
    }
    try {
      return await context.decodeAudioData(await response.arrayBuffer())
    } catch (error) {
      console.warn(`Could not decode sound ${id}.`, error)
      return null
    }
  }).catch((error: unknown) => {
    console.warn(`Could not load sound ${id}.`, error)
    return null
  })

  buffers.set(id, loading)
  return loading
}

async function playNow(id: SoundId, context: AudioContext): Promise<void> {
  if (!getSoundEnabled() || document.hidden) return

  const day = localDay(deviceTimeZone())
  const voiceKey = VOICES.has(id) ? `subul:sound:voice:${id}:${day}` : null
  if (voiceKey && (window.localStorage.getItem(voiceKey) === '1' || pendingVoices.has(voiceKey))) return
  if (voiceKey) pendingVoices.add(voiceKey)

  try {
    const buffer = await loadBuffer(fileId(id), context)
    if (!buffer || !getSoundEnabled() || document.hidden) return

    const source = context.createBufferSource()
    const gain = context.createGain()
    source.buffer = buffer
    gain.gain.value = VOICES.has(id) ? 0.9 : 0.6
    source.connect(gain)
    gain.connect(context.destination)
    source.start()
    if (voiceKey) window.localStorage.setItem(voiceKey, '1')
  } finally {
    if (voiceKey) pendingVoices.delete(voiceKey)
  }
}

function flushQueue(context: AudioContext): void {
  for (const item of queued.splice(0)) {
    if (Date.now() - item.queuedAt > MAX_QUEUE_AGE_MS) {
      item.resolve()
      continue
    }
    void playNow(item.id, context).then(item.resolve, (error: unknown) => {
      console.warn('Could not play sound.', error)
      item.resolve()
    })
  }
}

function activateAudio(): void {
  if (!getSoundEnabled() || document.hidden) return
  const context = createAudioContext()
  if (!context) {
    for (const item of queued.splice(0)) item.resolve()
    return
  }
  if (context.state === 'running') {
    flushQueue(context)
    return
  }

  void context.resume().then(() => {
    if (context.state === 'running') flushQueue(context)
  }).catch((error: unknown) => {
    if (!resumeWarningShown) {
      console.warn('Could not resume sound playback.', error)
      resumeWarningShown = true
    }
  })
}

export function play(id: SoundId): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !getSoundEnabled() || document.hidden) {
    return Promise.resolve()
  }
  if (!audioContext || audioContext.state !== 'running') {
    return new Promise((resolve) => queued.push({ id, queuedAt: Date.now(), resolve }))
  }
  return playNow(id, audioContext).catch((error: unknown) => {
    console.warn('Could not play sound.', error)
  })
}

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', activateAudio, { capture: true })
  window.addEventListener('keydown', activateAudio, { capture: true })
}
