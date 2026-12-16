import { expect, test } from '@playwright/test'
import { finishOnboarding, pastStumble, signIn } from './support/auth'

test.use({ timezoneId: 'Asia/Amman' })

test('the week card shows the station, and «عملته» is saved for that week', async ({ page }) => {
  await signIn(page)
  await finishOnboarding(page)
  await expect(page).toHaveURL(/\/today$/)
  await page.clock.setFixedTime(new Date('2026-12-25T12:00:00+03:00')) // week 1
  await page.reload()
  await pastStumble(page)

  const card = page.getByRole('region', { name: 'محطة الأسبوع' })
  await expect(card).toContainText('سورة الكهف، الآيات 1–8')
  await expect(card).toContainText('الدنيا زينة واختبار')
  // The verses and the hadith are one tap away.
  await card.getByRole('button', { name: 'آيات الأسبوع والحديث' }).click()
  await expect(card).toContainText('إنما الأعمال بالنيات')
  await expect(card.locator('[data-verse]')).toHaveCount(8)
  await expect(card.getByRole('link', { name: 'النص من مشروع تنزيل' })).toHaveAttribute('href', 'https://tanzil.net/')
  await expect(card.getByRole('link', { name: /quran\.com/ })).toHaveAttribute('href', 'https://quran.com/18/1-8')

  const done = card.getByRole('button', { name: 'عملته' })
  await expect(done).toHaveAttribute('aria-pressed', 'false')
  const saved = page.waitForResponse((r) => r.url().includes('/curriculum_done') && r.request().method() === 'POST')
  // Gold only once achieved: the strip is neutral until «عملته».
  const strip = card.locator('[data-done]')
  await expect(strip).toHaveAttribute('data-done', 'false')
  await expect(strip).not.toHaveClass(/bg-gold-soft/)
  await done.click()
  expect((await saved).ok()).toBe(true)
  await expect(strip).toHaveClass(/bg-gold-soft/)

  // Prove it is on the server: forget the device copy and reload.
  await page.evaluate(() => new Promise((r) => { const q = indexedDB.deleteDatabase('keyval-store'); q.onsuccess = q.onerror = q.onblocked = () => r(null) }))
  await page.reload()
  await pastStumble(page) // the device forgot it was shown today
  await expect(done).toHaveAttribute('aria-pressed', 'true')
})
