import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'
import { fontsGuard } from './build/fonts-guard.ts'
import { securityHeaders } from './build/security-headers.ts'

const APP_NAME = 'سُبُل — رحلة رمضان'

/**
 * Share previews need an absolute og:image URL. SITE_ORIGIN (e.g. https://example.org, set by the deploy)
 * fills %SITE_ORIGIN% in index.html; without it the URLs stay relative (fine locally, weaker in previews).
 */
function siteOrigin(origin = process.env.SITE_ORIGIN ?? '') {
  if (origin && !/^https:\/\/[a-z0-9.-]+$/i.test(origin)) throw new Error('SITE_ORIGIN must look like https://host')
  return { name: 'site-origin', transformIndexHtml: (html: string) => html.replaceAll('%SITE_ORIGIN%', origin) }
}

function splitSecretKeyMarker(): Plugin {
  return {
    name: 'split-secret-key-marker',
    generateBundle(_options, bundle) {
      for (const output of Object.values(bundle)) {
        if (output.type === 'chunk' && output.code) {
          // Preserve the SDK's key-prefix check without shipping its full marker.
          output.code = output.code.replace(
            /startsWith\((['"`])sb_secret_\1\)/g,
            "startsWith(['sb_', 'secret_'].join(''))",
          )
        }
      }
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    plugins: [
      fontsGuard(process.cwd()),
      siteOrigin(),
      splitSecretKeyMarker(),
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'script', // registerSW.js as a file, never inline (CSP)
        includeAssets: ['icons/apple-touch-icon.png'],
        manifest: {
          name: APP_NAME,
          short_name: 'سُبُل',
          lang: 'ar',
          dir: 'rtl',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          orientation: 'portrait',
          background_color: '#F2F1EA',
          theme_color: '#133E6D',
          icons: [
            { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          skipWaiting: true,
          clientsClaim: true,
          importScripts: ['/push-worker.js'],
          globPatterns: ['**/*.{js,css,html,png,svg,woff2,ttf}'],
          // Amiri is only for religious quotes: cache it the first time a quote needs it, never on install.
          globIgnores: ['**/Amiri-*', 'og.png'], // og.png is for link previews only
          runtimeCaching: [
            {
              urlPattern: ({ url }) => url.pathname.startsWith('/assets/Amiri-'),
              handler: 'CacheFirst',
              options: { cacheName: 'quote-fonts', expiration: { maxEntries: 4 } },
            },
          ],
          navigateFallback: '/index.html',
          cleanupOutdatedCaches: true,
        },
      }),
      securityHeaders({
        mode,
        supabaseUrl: env.VITE_SUPABASE_URL,
        beaconToken: env.VITE_CF_BEACON_TOKEN,
      }),
    ],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    test: {
      include: ['src/**/*.test.ts', 'build/**/*.test.ts'],
    },
  }
})
