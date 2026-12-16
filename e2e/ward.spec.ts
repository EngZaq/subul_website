import { expect, test } from '@playwright/test'
import { codeFor, newEmail } from './support/auth'

test('a visitor signs in from a shared ward and completes it without onboarding', async ({ page }) => {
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
  await expect(page.getByLabel('من أي جامعة؟')).toBeVisible()
  await expect(page.getByLabel('الاسم اللي نناديك فيه')).toHaveCount(0)
  await page.getByLabel('من أي جامعة؟').selectOption({ label: 'الجامعة الأردنية' })
  await page.getByRole('button', { name: 'سجّل إتمامي' }).click()
  await expect(page.getByText(/إنت واحد من \d+ أتمّوا هالورد/)).toBeVisible()
})
