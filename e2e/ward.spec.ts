import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { codeFor, newEmail } from './support/auth'

test('an unpublished ward links to the latest published one', async ({ page }) => {
  await page.goto('/w/ward-not-published-local-preview')
  await expect(page.getByRole('heading', { level: 1, name: 'هالورد خلص' })).toBeVisible()
  await expect(page.getByText('في ورد جديد بستناك')).toBeVisible()
  const latestWardLink = page.getByRole('link', { name: 'روح للورد الجديد' })
  await expect(latestWardLink).toHaveAttribute('href', '/w/ward-local-preview')
  await latestWardLink.click()
  await expect(page).toHaveURL(/\/w\/ward-local-preview$/)
  await expect(page.getByRole('heading', { level: 1, name: 'ورد تجريبي محلي' })).toBeVisible()
})

test('a visitor signs in from a shared ward and completes it without onboarding questions', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'canShare', {
      configurable: true,
      value: () => false,
    })
  })
  await page.goto('/w/ward-local-preview')
  await expect(page.getByRole('heading', { level: 1, name: 'ورد تجريبي محلي' })).toBeVisible()
  await expect(page.getByText('هذا مثال تجريبي محلي لاختبار الصفحة فقط.')).toBeVisible()
  await expect(page.getByText('أتمّوا هالورد')).toHaveCount(0)

  await page.getByRole('button', { name: 'أتممت الورد' }).click()
  await expect(page).toHaveURL(/\/start$/)
  const email = newEmail()
  await page.getByLabel('إيميلك').fill(email)
  await page.getByRole('button', { name: 'ابعتلي رمز الدخول' }).click()
  await expect(page.getByLabel('رمز الدخول')).toBeVisible({ timeout: 20_000 })
  await page.getByLabel('رمز الدخول').fill(await codeFor(email))
  await page.getByRole('button', { name: 'دخول' }).click()

  await expect(page).toHaveURL(/\/w\/ward-local-preview$/, { timeout: 20_000 })
  await expect(page.getByLabel('اسمك')).toBeVisible()
  await expect(page.getByText('بيشوفه فريق سُبُل بس')).toBeVisible()
  await page.getByLabel('اسمك').fill('زيد اختبار')
  await page.getByRole('radio', { name: 'شب' }).click()
  await expect(page.getByRole('radio', { name: 'شب' })).toHaveAttribute('aria-checked', 'true')
  await page.getByLabel('رقم الهاتف (واتساب)').fill('0791234567')
  await expect(page.getByRole('link', { name: 'ليش بنطلب رقمك؟' })).toHaveAttribute('href', '/privacy')
  await page.getByRole('button', { name: 'يلا نكمّل' }).click()

  await expect(page.getByLabel('من أي جامعة؟')).toBeVisible()
  await expect(page.getByLabel('اسمك')).toHaveCount(0)
  await page.getByLabel('من أي جامعة؟').selectOption({ label: 'أخرى' })
  await expect(page.getByLabel('اسم الجامعة')).toHaveCount(0)
  const completionRequest = page.waitForRequest((request) => (
    request.url().includes('/rest/v1/ward_completions') && request.method() === 'POST'
  ))
  await page.getByRole('button', { name: 'سجّل إتمامي' }).click()
  expect((await completionRequest).postDataJSON()).toEqual(expect.objectContaining({ university: null }))
  await expect(page.getByText(/إنت واحد من \d+ أتمّوا هالورد/)).toBeVisible()

  const shareButton = page.getByRole('button', { name: 'شارك على الستوري' })
  await expect(shareButton).toHaveAttribute('data-story-line', 'إنت واحد من')
  await expect(shareButton).toBeEnabled({ timeout: 20_000 })
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    shareButton.click(),
  ])
  expect(download.suggestedFilename()).toBe('subul-ward.png')

  const outputPath = testInfo.project.name === 'chromium'
    ? resolve(process.cwd(), 'design/ward/generated-card.png')
    : testInfo.outputPath('subul-ward.png')
  await download.saveAs(outputPath)
  const png = await readFile(outputPath)
  expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
  const dimensions = await page.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0))
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }))
    const size = { width: bitmap.width, height: bitmap.height }
    bitmap.close()
    return size
  }, png.toString('base64'))
  expect(dimensions).toEqual({ width: 1080, height: 1920 })
})
