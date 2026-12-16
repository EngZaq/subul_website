import * as webpush from 'jsr:@negrel/webpush@^0.5.0'

interface PushRow {
  id: string
  user_id: string
  endpoint: string
  p256dh: string
  auth: string
  last_sent_at: string | null
  enabled: boolean
}

interface ProfileRow {
  id: string
  timezone: string
  reminder_after: 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'
}

interface DayRow {
  user_id: string
  day: string
  updated_at: string
}

const ANCHOR_MINUTES = {
  fajr: 345,
  dhuhr: 765,
  asr: 960,
  maghrib: 1110,
  isha: 1230,
}

function minuteInTimeZone(date: Date, timezone: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? 0)
  const minute = Number(parts.find((part) => part.type === 'minute')?.value ?? 0)
  return hour * 60 + minute
}

async function rest<T>(url: string, serviceRole: string, path: string): Promise<T[]> {
  const response = await fetch(`${url}/rest/v1/${path}`, {
    headers: {
      apikey: serviceRole,
      authorization: `Bearer ${serviceRole}`,
    },
  })
  if (!response.ok) throw new Error(`rest request failed: ${response.status}`)
  return await response.json() as T[]
}

async function patch(url: string, serviceRole: string, path: string, body: object): Promise<void> {
  const response = await fetch(`${url}/rest/v1/${path}`, {
    method: 'PATCH',
    headers: {
      apikey: serviceRole,
      authorization: `Bearer ${serviceRole}`,
      'content-type': 'application/json',
      prefer: 'return=minimal',
    },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`rest patch failed: ${response.status}`)
}

Deno.serve(async (request) => {
  const cronSecret = Deno.env.get('REMINDER_CRON_SECRET')
  const suppliedSecret = request.headers.get('x-subul-cron-secret')
  if (!cronSecret || suppliedSecret !== cronSecret) {
    return new Response('forbidden', { status: 403 })
  }
  const url = Deno.env.get('SUPABASE_URL')
  const serviceRole = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const vapidKeysJson = Deno.env.get('VAPID_KEYS_JSON')
  const vapidContact = Deno.env.get('VAPID_CONTACT') ?? 'mailto:privacy@subul.org'
  if (!url || !serviceRole || !vapidKeysJson) {
    return new Response('reminder configuration missing', { status: 503 })
  }

  try {
    const allowedPushHost = (endpoint: string): boolean => {
      try {
        const host = new URL(endpoint).hostname.toLowerCase()
        return host === 'fcm.googleapis.com'
          || host.endsWith('.push.googleapis.com')
          || host === 'updates.push.services.mozilla.com'
          || host === 'web.push.apple.com'
          || host.endsWith('.notify.windows.com')
          || host.endsWith('.wns.windows.com')
      } catch {
        return false
      }
    }
    const vapidKeys = await webpush.importVapidKeys(JSON.parse(vapidKeysJson), { extractable: false })
    const appServer = await webpush.ApplicationServer.new({ contactInformation: vapidContact, vapidKeys })
    const [subscriptions, profiles, days] = await Promise.all([
      rest<PushRow>(url, serviceRole, 'push_subscriptions?enabled=eq.true&select=id,user_id,endpoint,p256dh,auth,last_sent_at,enabled'),
      rest<ProfileRow>(url, serviceRole, 'profiles?select=id,timezone,reminder_after'),
      rest<DayRow>(url, serviceRole, 'day_logs?select=user_id,day,updated_at&order=day.desc'),
    ])
    const profileById = new Map(profiles.map((profile) => [profile.id, profile]))
    const latestDay = new Map<string, DayRow>()
    for (const day of days) {
      if (!latestDay.has(day.user_id)) latestDay.set(day.user_id, day)
    }
    const now = new Date()
    let sent = 0

    for (const subscriptionRow of subscriptions) {
      if (!allowedPushHost(subscriptionRow.endpoint)) continue
      const profile = profileById.get(subscriptionRow.user_id)
      if (!profile) continue
      const minute = minuteInTimeZone(now, profile.timezone)
      const target = ANCHOR_MINUTES[profile.reminder_after]
      const inDailyWindow = minute >= target && minute < target + 15
      const latest = latestDay.get(subscriptionRow.user_id)
      const quietSince = latest
        ? Math.floor((now.getTime() - Date.parse(`${latest.day}T00:00:00Z`)) / 86_400_000)
        : 999
      const inQuietWindow = inDailyWindow && quietSince >= 2
      if (!inDailyWindow) continue

      const lastSent = subscriptionRow.last_sent_at ? Date.parse(subscriptionRow.last_sent_at) : 0
      if (now.getTime() - lastSent < 23 * 60 * 60 * 1000) continue
      const localDay = new Intl.DateTimeFormat('en-CA', {
        timeZone: profile.timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(now)
      if (latest?.day === localDay) continue

      try {
        const subscriber = appServer.subscribe({
          endpoint: subscriptionRow.endpoint,
          keys: { p256dh: subscriptionRow.p256dh, auth: subscriptionRow.auth },
        })
        await subscriber.pushTextMessage(JSON.stringify({
          title: 'سُبُل',
          body: inQuietWindow ? 'رجعت لرحلتك؟ خطوة صغيرة تكفي.' : 'إمكانك تسجّل يومك بهدوء.',
          tag: inQuietWindow ? 'subul-quiet' : 'subul-daily',
        }), {})
        await patch(url, serviceRole, `push_subscriptions?id=eq.${subscriptionRow.id}`, { last_sent_at: now.toISOString() })
        await fetch(`${url}/rest/v1/reminder_deliveries`, {
          method: 'POST',
          headers: {
            apikey: serviceRole,
            authorization: `Bearer ${serviceRole}`,
            'content-type': 'application/json',
            prefer: 'return=minimal',
          },
          body: JSON.stringify({
            subscription_id: subscriptionRow.id,
            user_id: subscriptionRow.user_id,
            kind: inQuietWindow ? 'quiet' : 'daily',
          }),
        })
        sent++
      } catch {
        // Do not disable a subscription on a transient push failure.
      }
    }
    return new Response(JSON.stringify({ sent }), {
      headers: { 'content-type': 'application/json' },
    })
  } catch (error) {
    return new Response(error instanceof Error ? error.message : 'reminder failed', { status: 500 })
  }
})
