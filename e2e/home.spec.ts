import { expect, test, type ConsoleMessage, type Page } from '@playwright/test'

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i

function collectProblems(page: Page) {
  const problems: string[] = []
  page.on('console', (m: ConsoleMessage) => {
    if (m.type() === 'error' || /content security policy/i.test(m.text())) problems.push(m.text())
  })
  page.on('pageerror', (e) => problems.push(e.message))
  return problems
}

async function waitForServiceWorker(page: Page) {
  await expect.poll(
    () => page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration()
      return Boolean(registration?.active?.state === 'activated')
    }),
    { timeout: 15_000 },
  ).toBe(true)
  // The first visit is not controlled by the worker yet; reload once so it is.
  if (!(await page.evaluate(() => !!navigator.serviceWorker.controller))) await page.reload()
  await expect.poll(
    () => page.evaluate(() => !!navigator.serviceWorker.controller),
    { timeout: 10_000 },
  ).toBe(true)
}

test('sign-in page is Arabic, RTL, titled, and has no console or CSP errors', async ({ page }) => {
  const problems = collectProblems(page)
  const response = await page.goto('/start')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
  await expect(page).toHaveTitle('سُبُل — رحلة رمضان')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('رحلة رمضان')

  const csp = response?.headers()['content-security-policy'] ?? ''
  expect(csp).toContain("default-src 'self'")
  expect(csp).not.toMatch(/unsafe-/)

  await waitForServiceWorker(page)
  expect(problems).toEqual([])
})

test('manifest is installable: Arabic, RTL, standalone, icons reachable', async ({ page, request }) => {
  await page.goto('/')
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(href).toBeTruthy()
  const manifest = await (await request.get(href!)).json()
  expect(manifest).toMatchObject({ lang: 'ar', dir: 'rtl', display: 'standalone', start_url: '/' })
  const sizes = manifest.icons.map((i: { sizes: string }) => i.sizes)
  expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']))
  expect(manifest.icons.some((i: { purpose?: string }) => i.purpose === 'maskable')).toBe(true)
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true)
})

test('works offline after the first visit', async ({ page, context }) => {
  await page.goto('/start')
  await waitForServiceWorker(page)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('رحلة رمضان')
  await expect(page.getByRole('status')).toBeVisible()
  await context.setOffline(false)
  await expect(page.getByRole('status')).toBeHidden()
})

test('dark mode follows the device', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  expect(await bg()).toBe('rgb(242, 241, 234)') // --paper light
  await page.emulateMedia({ colorScheme: 'dark' })
  expect(await bg()).toBe('rgb(15, 27, 42)') // --paper dark
})

test('no personal data in URLs (CLAUDE.md rule 11)', async ({ page }) => {
  await page.goto('/')
  const urls = [page.url(), ...(await page.locator('a[href]').evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? '')))]
  for (const url of urls) {
    expect(url).not.toMatch(UUID)
    expect(url).not.toContain('@')
  }
})
