import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'
import { fontsGuard } from './build/fonts-guard.ts'
import { securityHeaders } from './build/security-headers.ts'

const APP_NAME = 'سُبُل — رحلة رمضان'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    plugins: [
      fontsGuard(process.cwd()),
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
          globPatterns: ['**/*.{js,css,html,png,svg,woff2,ttf}'],
          // Amiri is only for religious quotes: cache it the first time a quote needs it, never on install.
          globIgnores: ['**/Amiri-*'],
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
