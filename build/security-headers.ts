import type { Plugin } from 'vite'

/**
 * Writes dist/_headers (Cloudflare Workers static assets) for the build mode, and injects the
 * Cloudflare Web Analytics beacon in production only.
 *
 * CLAUDE.md rule 8: CSP = self + Supabase + Turnstile. The single exception is Web Analytics,
 * production only. Never add 'unsafe-inline' and never widen this list without the human's approval.
 */

const TURNSTILE = 'https://challenges.cloudflare.com'
const ANALYTICS_SCRIPT = 'https://static.cloudflareinsights.com'
const ANALYTICS_CONNECT = 'https://cloudflareinsights.com'

export interface SecurityHeadersOptions {
  mode: string
  supabaseUrl: string | undefined
  beaconToken: string | undefined
}

export function analyticsEnabled({ mode, beaconToken }: SecurityHeadersOptions) {
  return mode === 'production' && Boolean(beaconToken)
}

export function contentSecurityPolicy(opts: SecurityHeadersOptions): string {
  if (!opts.supabaseUrl) throw new Error('VITE_SUPABASE_URL is required to build the CSP')
  const supabase = new URL(opts.supabaseUrl)
  const analytics = analyticsEnabled(opts)
  const wss = `${supabase.protocol === 'https:' ? 'wss:' : 'ws:'}//${supabase.host}`

  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': ["'self'", TURNSTILE, ...(analytics ? [ANALYTICS_SCRIPT] : [])],
    'style-src': ["'self'"],
    'font-src': ["'self'"],
    'img-src': ["'self'", 'data:'],
    'connect-src': ["'self'", supabase.origin, wss, ...(analytics ? [ANALYTICS_CONNECT] : [])],
    'frame-src': [TURNSTILE],
    'worker-src': ["'self'"],
    'manifest-src': ["'self'"],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
  }
  const csp = Object.entries(directives).map(([k, v]) => `${k} ${v.join(' ')}`)
  // Local http Supabase (dev, CI) must not be upgraded to https.
  if (supabase.protocol === 'https:') csp.push('upgrade-insecure-requests')
  const policy = csp.join('; ')
  if (policy.includes('unsafe-')) throw new Error('CSP must never contain unsafe-* sources')
  return policy
}

export function headersFile(opts: SecurityHeadersOptions): string {
  return [
    '/*',
    `  Content-Security-Policy: ${contentSecurityPolicy(opts)}`,
    '  Strict-Transport-Security: max-age=31536000; includeSubDomains',
    '  X-Content-Type-Options: nosniff',
    '  Referrer-Policy: strict-origin-when-cross-origin',
    '  Permissions-Policy: geolocation=(self), camera=(), microphone=(), payment=(), usb=(), interest-cohort=()',
    '  Cross-Origin-Opener-Policy: same-origin',
    '',
    '/assets/*',
    '  Cache-Control: public, max-age=31536000, immutable',
    '',
    '/sw.js',
    '  Cache-Control: no-cache',
    '',
    '/registerSW.js',
    '  Cache-Control: no-cache',
    '',
    '/manifest.webmanifest',
    '  Cache-Control: no-cache',
    '',
  ].join('\n')
}

export function securityHeaders(opts: SecurityHeadersOptions): Plugin {
  return {
    name: 'subul:security-headers',
    apply: 'build',
    buildStart() {
      // A real production deploy must ship analytics; a plain local/CI build may skip it.
      if (process.env.SUBUL_DEPLOY === 'production' && !analyticsEnabled(opts)) {
        throw new Error('Production deploy needs VITE_CF_BEACON_TOKEN in .env.production')
      }
    },
    transformIndexHtml() {
      if (!analyticsEnabled(opts)) return []
      // External file with a data attribute: allowed by the CSP, no inline script.
      return [
        {
          tag: 'script',
          attrs: {
            defer: true,
            src: `${ANALYTICS_SCRIPT}/beacon.min.js`,
            'data-cf-beacon': JSON.stringify({ token: opts.beaconToken }),
          },
          injectTo: 'body',
        },
      ]
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: '_headers', source: headersFile(opts) })
    },
  }
}
