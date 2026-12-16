import { defineConfig, devices } from '@playwright/test'

// Runs against `wrangler dev` serving dist/, so the real _headers (CSP) apply, as in production.
// Build first: npm run build (CI does this before running Playwright).
const PORT = process.env.PLAYWRIGHT_PORT ?? '8787'

export default defineConfig({
  testDir: './e2e',
  workers: 2,
  timeout: 45_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    viewport: { width: 360, height: 800 },
    locale: 'ar-JO',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Pixel 7'], viewport: { width: 360, height: 800 } } },
    { name: 'webkit', use: { ...devices['iPhone 15'], viewport: { width: 360, height: 800 } } },
    // Same specs on a laptop screen: one codebase, mobile first, centred column from 768px.
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: `npx wrangler dev --port ${PORT} --ip 127.0.0.1 --log-level warn`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    env: { WRANGLER_HIDE_BANNER: 'true', WRANGLER_SEND_METRICS: 'false' },
  },
})
