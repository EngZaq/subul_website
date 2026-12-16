import { expect, test } from '@playwright/test'
import { finishOnboarding, signIn } from './support/auth'

test.use({ timezoneId: 'Asia/Amman' })

// Week N's regular challenge in the feminine (seeded drafts, approved locally by seed.local.sql).
const CHALLENGE_F = [
  'اكتبي نيتك من الرحلة بسطر', 'ركعتين نافلة كل يوم', 'وردك بوقت ثابت كل يوم', 'ادعي لصاحبة بظهر الغيب كل يوم',
  'اكتبي نعمة وحدة كل يوم', '100 تسبيحة كل يوم', 'اتركي شغلة وحدة بتبعدك عن الله', 'صفحة تفسير كل يوم',
  'يوم كامل بدون شكوى', 'عمل خير خفي كل يوم', 'دعاء العشر الأواخر كل ليلة',
]

test('«إذا تعثّرت» shows the matching message first, in the feminine for a sister', async ({ page }) => {
  await signIn(page)
  await finishOnboarding(page, { name: 'فاطمة', sister: true })
  await expect(page).toHaveURL(/\/today$/)

  // «اليوم صعب»: the day drops to the minimum, then the fatigue message comes first.
  await page.getByRole('button', { name: 'اليوم صعب؟ خفّفي للحد الأدنى' }).click()
  await expect(page).toHaveURL(/\/stumble$/)
  const messages = page.locator('article[data-topic]')
  await expect(messages).toHaveCount(6)
  await expect(messages.first()).toHaveAttribute('data-topic', 'fatigue')
  await expect(messages.first()).toContainText('ارجعي للحد الأدنى')
  await page.getByRole('button', { name: 'رجوع' }).click()
  await expect(page.getByText('يومك محفوظ')).toBeVisible()

  // Back after two silent days (and inside the curriculum): the return message shows first, once.
  const firstWeek = Date.parse('2026-12-24T12:00:00+03:00')
  const later = Math.max(Date.now() + 3 * 86_400_000, firstWeek + 86_400_000)
  await page.clock.setFixedTime(later)
  await page.reload()
  await expect(page).toHaveURL(/\/stumble$/)
  await expect(messages.first()).toHaveAttribute('data-topic', 'return')
  await expect(messages.first()).toContainText('رجعتي، وهاد أهم من كل اللي فاتك.')
  await page.getByRole('button', { name: 'رجوع' }).click()
  await expect(page).toHaveURL(/\/today$/)

  // The week's challenge addresses her too.
  const week = Math.floor((later - firstWeek) / (7 * 86_400_000))
  await expect(page.getByRole('region', { name: 'محطة الأسبوع' })).toContainText(CHALLENGE_F[week])
  await page.reload()
  await expect(page.getByRole('region', { name: 'محطة الأسبوع' })).toBeVisible()
  await expect(page).toHaveURL(/\/today$/)
})
