import { get, set } from 'idb-keyval'
import { useEffect, useState } from 'react'
import { navigate, PATHS } from '@/app/router'
import { getStumbleMessages, type StumbleMessage, type StumbleTopic } from '@/lib/data'

const CACHE_KEY = 'stumble-messages'

/** The approved messages, offline-first: the device copy at once, then the server's. */
export function useStumbleMessages() {
  const [messages, setMessages] = useState<StumbleMessage[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    void (async () => {
      setFailed(false)
      const cached = await get<StumbleMessage[]>(CACHE_KEY)
      if (alive && cached) setMessages(cached)
      try {
        const fresh = await getStumbleMessages()
        await set(CACHE_KEY, fresh)
        if (alive) setMessages(fresh)
      } catch {
        if (alive && !cached) setFailed(true)
      }
    })()
    return () => {
      alive = false
    }
  }, [attempt])

  return { messages, failed, retry: () => setAttempt((n) => n + 1) }
}

// The topic to show first travels in app state, never in the URL (CLAUDE.md rule 11).
let firstTopic: StumbleTopic | null = null

/** Opens «إذا تعثّرت», with `topic` first when the page opens by itself. */
export function openStumble(topic: StumbleTopic | null = null) {
  firstTopic = topic
  navigate(PATHS.stumble)
  window.scrollTo(0, 0)
}

export const stumbleFirst = () => firstTopic
