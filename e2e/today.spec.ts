import { expect, test, type Page } from '@playwright/test'
import { finishOnboarding, signIn } from './support/auth'

test.use({ timezoneId: 'Asia/Amman' })

const status = (page: Page) => page.getByRole('status').filter({ hasText: /محفوظ|نحفظ/ })
const clearDeviceStore = (page: Page) =>
  page.evaluate(() => new Promise((r) => { const q = indexedDB.deleteDatabase('keyval-store'); q.onsuccess = q.onerror = q.onblocked = () => r(null) }))

async function logPrayer(page: Page, prayer: string, choice: string) {
  await page.getByRole('button', { name: new RegExp(`^${prayer}`) }).click()
  await page.getByRole('radiogroup', { name: `صلاة ${prayer}` }).getByRole('radio', { name: choice }).click()
}

async function logWholeDay(page: Page, { sister = false } = {}) {
  await logPrayer(page, 'الفجر', sister ? 'بوقتها' : 'جماعة')
  await logPrayer(page, 'الظهر', 'بوقتها')
  await logPrayer(page, 'العصر', 'متأخرة')
  await logPrayer(page, 'المغرب', 'بوقتها')
  await logPrayer(page, 'العشاء', 'فاتتني')
  const checks = page.getByRole('checkbox')
  for (let i = 0; i < (await checks.count()); i++) await checks.nth(i).click()
}

test('a whole day logs in under a minute, completes the day, and is saved on the server', async ({ page }) => {
  await signIn(page)
  await finishOnboarding(page)
  await expect(page).toHaveURL(/\/today$/)
  const tree = page.getByRole('region', { name: 'شجرة سُبُل' })
  await expect.poll(() => tree.locator('[data-tree-artwork]').evaluate((artwork) => artwork.getBoundingClientRect().height)).toBe(120)

  const started = Date.now()
  await logWholeDay(page)
  await expect(page.getByText('يومك محفوظ')).toBeVisible()
  expect(Date.now() - started).toBeLessThan(60_000)
  await expect(status(page)).toHaveText('محفوظ')

  // Prove it is on the server: forget the device copy and reload.
  await clearDeviceStore(page)
  await page.reload()
  await expect(page.getByText('يومك محفوظ')).toBeVisible()
  await expect(page.getByRole('button', { name: 'الفجر: جماعة' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'العشاء: فاتتني' })).toBeVisible()
})

test('logging works offline, survives a reload, and syncs on reconnect', async ({ page, context }) => {
  await signIn(page)
  await finishOnboarding(page)
  await expect(page.getByRole('checkbox').first()).toBeVisible()
  await page.evaluate(async () => { await navigator.serviceWorker.ready })

  await context.setOffline(true)
  await logPrayer(page, 'الفجر', 'بوقتها')
  await page.getByRole('checkbox').first().click()
  await expect(status(page)).toContainText('محفوظ على جهازك')

  // Open the app again with no network: everything is still there.
  await page.reload()
  await expect(page.getByRole('button', { name: 'الفجر: بوقتها' })).toBeVisible()
  await expect(page.getByRole('checkbox').first()).toBeChecked()

  await context.setOffline(false)
  await expect(status(page)).toHaveText('محفوظ', { timeout: 15_000 })
  await clearDeviceStore(page)
  await page.reload()
  await expect(page.getByRole('button', { name: 'الفجر: بوقتها' })).toBeVisible()
  await expect(page.getByRole('checkbox').first()).toBeChecked()
})

test('the hard-day link keeps the day at the minimum', async ({ page }) => {
  await signIn(page)
  await finishOnboarding(page)
  const hardDaySaved = page.waitForResponse((r) => r.url().includes('/day_logs') && r.request().method() === 'POST')
  await page.getByRole('button', { name: 'اليوم صعب؟ خفّف للحد الأدنى' }).click()
  // «إذا تعثّرت» opens first, with the fatigue message, but only after the hard day is recorded.
  await expect(page).toHaveURL(/\/stumble$/)
  expect((await hardDaySaved).ok()).toBe(true)
  await page.getByRole('button', { name: 'رجوع' }).click()
  await expect(page.getByText('يومك محفوظ')).toBeVisible()
  await expect(page.getByText('بالحد الأدنى، وهذا يكفي اليوم.')).toBeVisible()
  for (const box of await page.getByRole('checkbox').all()) await expect(box).toBeChecked()
  // And it is on the server: the kept day (and so the run) survives forgetting the device copy.
  await expect(status(page)).toHaveText('محفوظ', { timeout: 15_000 })
  await clearDeviceStore(page)
  await page.reload()
  await expect(page.getByText('يومك محفوظ')).toBeVisible()
  await expect(page.getByText('بالحد الأدنى، وهذا يكفي اليوم.')).toBeVisible()
  for (const box of await page.getByRole('checkbox').all()) await expect(box).toBeChecked()
})

test('sisters see "excused" and never "jamaah"', async ({ page }) => {
  await signIn(page)
  await finishOnboarding(page, { name: 'فاطمة', sister: true })
  await page.getByRole('button', { name: /^الفجر/ }).click()
  const picker = page.getByRole('radiogroup', { name: 'صلاة الفجر' })
  await expect(picker.getByRole('radio', { name: 'معذورة' })).toBeVisible()
  await expect(picker.getByRole('radio', { name: 'جماعة' })).toHaveCount(0)
  await picker.getByRole('radio', { name: 'معذورة' }).click()
  await expect(status(page)).toHaveText('محفوظ')
})

test('the garden opens and private before-after answers save', async ({ page }) => {
  await signIn(page)
  await finishOnboarding(page)
  await expect(page).toHaveURL(/\/today$/)

  await page.getByRole('button', { name: 'حديقتي وتقدّمي' }).click()
  await expect(page.getByRole('heading', { name: 'حديقتك وتقدّمك' })).toBeVisible()
  // A new participant's map starts the day they joined.
  await expect(page.getByRole('heading', { name: 'أيامك بالرحلة' })).toBeVisible()

  // Before Ramadan only the "before" question is asked.
  const textareas = page.getByRole('textbox')
  await expect(textareas).toHaveCount(1)
  await textareas.nth(0).fill('أريد أن أكون أدوم')
  await page.getByRole('button', { name: 'احفظ الإجابات' }).click()

  await expect(page.getByText('انحفظت. إجابتك محفوظة لك وحدك.')).toBeVisible()
  await page.getByRole('button', { name: 'رجوع لليوم' }).click()
  await expect(page).toHaveURL(/\/today$/)
})
