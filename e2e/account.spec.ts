import { expect, test, type Page } from '@playwright/test'
import { finishOnboarding, signIn } from './support/auth'

test.use({ serviceWorkers: 'block' })

async function mockProfileRole(page: Page, role: 'mentor' | 'admin') {
  await page.route(/\/rest\/v1\/profiles\?/, async (route) => {
    if (route.request().method() !== 'GET') return route.fallback()
    const response = await route.fetch()
    const body: unknown = await response.json()
    const setRole = (value: unknown) =>
      value && typeof value === 'object' ? Object.assign({}, value, { role }) : value
    const updated = Array.isArray(body) ? body.map(setRole) : setRole(body)
    await route.fulfill({ response, json: updated })
  })
}

async function signOutFromMenu(page: Page) {
  const standalone = await page.evaluate(() =>
    matchMedia('(display-mode: standalone)').matches
      || (navigator as Navigator & { standalone?: boolean }).standalone === true,
  )
  await page.getByRole('button', { name: 'حسابي', exact: true }).click()
  await page.getByRole('button', { name: 'تسجيل الخروج' }).click()
  await page.waitForURL(standalone ? /\/start$/ : /\/$/)
  if (standalone) await expect(page.getByLabel('إيميلك')).toBeVisible()
  else await expect(page.getByRole('link', { name: 'ابدأ رحلتك' }).first()).toBeVisible()
  return standalone
}

test('participant account menu is accessible and sign-out clears app state but keeps sound', async ({ page }) => {
  await signIn(page)
  await finishOnboarding(page)
  await expect(page).toHaveURL(/\/today$/)

  await page.evaluate(() => {
    localStorage.setItem('subul:sound', 'off')
    localStorage.setItem('subul:sound:voice:yeenak:test', '1')
    localStorage.setItem('subul:onboarding-step', 'q0')
    sessionStorage.setItem('subul:pending-ward', 'pending')
  })

  const trigger = page.getByRole('button', { name: 'حسابي', exact: true })
  await trigger.click()
  const menu = page.getByRole('navigation', { name: 'قائمة حسابي' })
  await expect(menu.getByRole('link', { name: 'يومي' })).toHaveAttribute('href', '/today')
  await expect(menu.getByRole('link', { name: 'الخصوصية' })).toHaveAttribute('href', '/privacy')
  await expect(menu.getByRole('link', { name: 'حذف الحساب' })).toHaveAttribute('href', '/privacy#delete')
  await expect(menu.getByRole('link', { name: 'مجموعتي' })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(trigger).toBeFocused()

  await trigger.click()
  await menu.getByRole('link', { name: 'حذف الحساب' }).click()
  await expect(page).toHaveURL(/\/privacy#delete$/)
  await expect(page.getByRole('button', { name: 'احذف حسابي' })).toBeInViewport()

  const standalone = await signOutFromMenu(page)
  const storage = await page.evaluate(() => ({
    sound: localStorage.getItem('subul:sound'),
    voice: localStorage.getItem('subul:sound:voice:yeenak:test'),
    onboarding: localStorage.getItem('subul:onboarding-step'),
    pendingWard: sessionStorage.getItem('subul:pending-ward'),
    path: location.pathname,
  }))
  expect(storage.path).toBe(standalone ? '/start' : '/')
  expect(storage.sound).toBe('off')
  expect(storage.voice).toBe('1')
  expect(storage.onboarding).toBeNull()
  expect(storage.pendingWard).toBeNull()
})

test('mentor lands on the group and can return to Today from the account menu', async ({ page }) => {
  await signIn(page)
  await mockProfileRole(page, 'mentor')
  await finishOnboarding(page)
  await page.goto('/start')
  await expect(page).toHaveURL(/\/mentor$/)
  await expect(page.getByRole('heading', { name: 'أعضاء مجموعتك' })).toBeVisible()

  await page.getByRole('button', { name: 'حسابي', exact: true }).click()
  const menu = page.getByRole('navigation', { name: 'قائمة حسابي' })
  await expect(menu.getByRole('link', { name: 'مجموعتي' })).toHaveAttribute('href', '/mentor')
  await expect(menu.getByRole('link', { name: 'الإدارة' })).toHaveCount(0)
  await menu.getByRole('link', { name: 'يومي' }).click()
  await expect(page).toHaveURL(/\/today$/)
})

test('admin lands on administration and can switch between its screens', async ({ page }) => {
  await signIn(page)
  await mockProfileRole(page, 'admin')
  await finishOnboarding(page)
  await page.goto('/start')
  await expect(page).toHaveURL(/\/admin$/)
  await expect(page.getByRole('heading', { name: 'الإدارة' })).toBeVisible()

  await page.getByRole('button', { name: 'حسابي', exact: true }).click()
  const menu = page.getByRole('navigation', { name: 'قائمة حسابي' })
  await expect(menu.getByRole('link', { name: 'الإدارة' })).toHaveAttribute('href', '/admin')
  await expect(menu.getByRole('link', { name: 'مجموعتي' })).toHaveAttribute('href', '/mentor')
  await menu.getByRole('link', { name: 'مجموعتي' }).click()
  await expect(page).toHaveURL(/\/mentor$/)

  await page.getByRole('button', { name: 'حسابي', exact: true }).click()
  await page.getByRole('navigation', { name: 'قائمة حسابي' }).getByRole('link', { name: 'الإدارة' }).click()
  await expect(page).toHaveURL(/\/admin$/)

  await page.getByRole('button', { name: 'حسابي', exact: true }).click()
  await page.getByRole('navigation', { name: 'قائمة حسابي' }).getByRole('link', { name: 'يومي' }).click()
  await expect(page).toHaveURL(/\/today$/)

})

test('admin signs in to /admin and signs out from the account menu', async ({ page }) => {
  await signIn(page)
  await mockProfileRole(page, 'admin')
  await finishOnboarding(page)
  await page.goto('/start')
  await expect(page).toHaveURL(/\/admin$/)
  await signOutFromMenu(page)
})
