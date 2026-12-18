import { expect, test, type Page } from '@playwright/test'
import { codeFor, finishOnboarding, newEmail, signIn } from './support/auth'

/**
 * The public welcome page at /, sign-in at /start, and the letter from Subul.
 * Locally both texts are approved (supabase/seed.local.sql); the fallback tests make the server answer
 * as it does for a text the reviewer has not approved yet (RLS hides the row).
 */

/** Ask for a key that doesn't exist: the same reply an unapproved (hidden) row gets. */
async function asIfUnapproved(page: Page) {
  await page.route('**/rest/v1/public_texts*', (route) =>
    route.fallback({ url: route.request().url().replace(/key=eq\.[a-z_]+/, 'key=eq.not_approved_yet') }),
  )
}

async function fillProfile(page: Page) {
  await page.getByLabel('الاسم اللي نناديك فيه').fill('زيد')
  await page.getByRole('radio', { name: 'شب', exact: true }).click()
  await page.getByLabel('رقم الهاتف (واتساب)').fill('0791234567')
  await page.getByRole('button', { name: 'يلا نكمّل' }).click()
}

test('signed out, / is the welcome page: hero, principle, journey, cards, no console or CSP errors', async ({ page }) => {
  const problems: string[] = []
  page.on('console', (m) => (m.type() === 'error' || /security policy/i.test(m.text())) && problems.push(m.text()))
  const thirdParty: string[] = []
  page.on('request', (r) => {
    const host = new URL(r.url()).hostname
    if (!['127.0.0.1', 'localhost'].includes(host) && !r.url().startsWith('data:')) thirdParty.push(r.url())
  })

  await page.goto('/')
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('سُبُل')
  await expect(page.getByText('ما تستنّى رمضان لتتغيّر.')).toBeVisible()
  const countdown = page.getByText(/^باقي/)
  await expect(countdown).toHaveCount(1)
  await expect(countdown).toContainText('على رمضان')
  const tree = page.getByRole('region', { name: 'شجرة سُبُل' })
  await expect(tree.getByText('كل يوم بيحافظ عليه حدا فينا بيسقيها. لما تكبر، بتكبر فينا كلنا.')).toBeVisible()
  await expect.poll(() => tree.locator('[data-tree-artwork]').evaluate((artwork) => artwork.getBoundingClientRect().height)).toBe(240)
  await expect(page.locator('blockquote')).toBeVisible()
  await expect(page.getByText('متفق عليه')).toBeVisible()
  await expect(page.locator('[aria-current="step"]')).toHaveCount(1)
  await expect(page.getByRole('heading', { name: 'خصوصيتك محفوظة' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'ازرعها اليوم' })).toBeVisible()
  // No horizontal scrolling at any width.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  expect(problems).toEqual([])
  expect(thirdParty).toEqual([])
})

test('both buttons on the welcome page reach /start', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'ابدأ رحلتك' }).first().click()
  await expect(page).toHaveURL(/\/start$/)
  await expect(page.getByLabel('إيميلك')).toBeVisible()

  await page.goto('/')
  await page.getByRole('link', { name: 'عندي حساب' }).click()
  await expect(page).toHaveURL(/\/start$/)
  await expect(page.getByLabel('إيميلك')).toBeVisible()

  // And the closing button, at the end of the page.
  await page.goto('/')
  await page.getByRole('link', { name: 'ابدأ رحلتك' }).last().click()
  await expect(page).toHaveURL(/\/start$/)
})

test('the privacy page is reachable from sign-in and back', async ({ page }) => {
  await page.goto('/start')
  await page.getByRole('link', { name: /الخصوصية/ }).click()
  await expect(page).toHaveURL(/\/privacy$/)
  await expect(page.getByRole('heading', { name: 'رقم الهاتف (واتساب)' })).toBeVisible()
  await expect(page.getByText('للدخول على حسابك بس.')).toBeVisible()
  await expect(page.getByText(/رسالة أسبوعية عن رحلتك/)).toHaveCount(0)
  await page.getByRole('button', { name: 'رجوع' }).click()
  await expect(page).toHaveURL(/\/start$/)
})

test('with reduced motion the plant is whole and still; otherwise it starts as a seed', async ({ page }) => {
  const fruitWidth = () => page.locator('svg[data-plant] [data-fruit]').first().evaluate((c) => c.getBoundingClientRect().width)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('svg[data-plant="still"]')).toHaveCount(1)
  expect(await fruitWidth()).toBeGreaterThan(0)

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(page.locator('svg[data-plant="growing"]')).toHaveCount(1)
  expect(await fruitWidth()).toBe(0)
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expect.poll(fruitWidth).toBeGreaterThan(0)
})

test('the riding plant never covers text on a wide screen', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 1024, 'desktop layout only')
  await page.goto('/')
  await expect(page.locator('svg[data-plant]')).toBeVisible()
  for (const y of [0, 0.25, 0.5, 0.75]) {
    await page.evaluate((f) => window.scrollTo(0, f * document.documentElement.scrollHeight), y)
    const overlap = await page.evaluate(() => {
      const p = document.querySelector('svg[data-plant]')!.getBoundingClientRect()
      const texts = [...document.querySelectorAll('h1,h2,h3,p,blockquote,li,a')].map((e) => e.getBoundingClientRect())
      return texts.some((t) => t.width > 0 && t.left < p.right && t.right > p.left && t.top < p.bottom && t.bottom > p.top)
    })
    expect(overlap, `plant over text at ${y * 100}%`).toBe(false)
  }
})

test('signed in, / goes straight to Today', async ({ page }) => {
  await signIn(page)
  await finishOnboarding(page)
  await expect(page).toHaveURL(/\/today$/)
  await page.goto('/')
  await expect(page).toHaveURL(/\/today$/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('من رحلتك')
})

test('the letter from Subul shows once, after the profile and before the first question', async ({ page }) => {
  await signIn(page)
  await fillProfile(page)
  await expect(page.getByRole('heading', { name: 'رسالة من سُبُل' })).toBeVisible()
  await expect(page.getByText('هالرحلة مش امتحان')).toBeVisible()
  await page.getByRole('button', { name: 'يلا نبلّش' }).click()
  await expect(page.getByRole('radio', { name: 'لسا ما بلّشت' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('radio', { name: 'لسا ما بلّشت' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'رسالة من سُبُل' })).toHaveCount(0)
})

test.describe('while the texts are not approved yet', () => {
  // Playwright routing cannot intercept requests handled by an active service worker.
  test.use({ serviceWorkers: 'block' })

  test('the welcome page leaves the hadith out and keeps the line under it', async ({ page }) => {
    await asIfUnapproved(page)
    await page.goto('/')
    await expect(page.getByText('دقيقة كل يوم أحسن من ساعة مرة بالشهر.')).toBeVisible()
    await page.waitForLoadState('networkidle')
    await expect(page.locator('blockquote')).toHaveCount(0)
    await expect(page.getByText('متفق عليه')).toHaveCount(0)
  })

  test('onboarding skips the letter and goes straight to the questions', async ({ page }) => {
    await asIfUnapproved(page)
    const email = newEmail()
    await page.goto('/start')
    await page.getByLabel('إيميلك').fill(email)
    await page.getByRole('button', { name: 'ابعتلي رمز الدخول' }).click()
    await page.getByLabel('رمز الدخول').fill(await codeFor(email))
    await page.getByRole('button', { name: 'دخول' }).click()
    await fillProfile(page)
    await expect(page.getByRole('radio', { name: 'لسا ما بلّشت' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'رسالة من سُبُل' })).toHaveCount(0)
  })
})
