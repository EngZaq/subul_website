import { expect, test } from '@playwright/test'
import { finishOnboarding, signIn } from './support/auth'

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i

test('a new person signs in with an email code, finishes onboarding and reaches Today', async ({ page }) => {
  const problems: string[] = []
  page.on('console', (m) => (m.type() === 'error' || /security policy/i.test(m.text())) && problems.push(m.text()))
  const started = Date.now()

  await signIn(page)
  await expect(page).toHaveURL(/\/onboarding$/)
  await finishOnboarding(page)
  await expect(page).toHaveURL(/\/today$/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('من رحلتك')
  expect(Date.now() - started).toBeLessThan(180_000) // BUILD_PLAN M1: under 3 minutes (a person is slower; the flow must not be)

  // CLAUDE.md rule 11: no tokens, ids or emails ever stay in the address bar.
  expect(page.url()).not.toMatch(UUID)
  expect(page.url()).not.toMatch(/token|@|#/)

  // The session and progress survive a reload.
  await page.reload()
  await expect(page).toHaveURL(/\/today$/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('من رحلتك')
  expect(problems).toEqual([])
})

test('a wrong code is refused calmly', async ({ page }) => {
  await page.goto('/start')
  await page.getByLabel('إيميلك').fill(`wrong-${Date.now()}@example.com`)
  await page.getByRole('button', { name: 'ابعتلي رمز الدخول' }).click()
  await page.getByLabel('رمز الدخول').fill('000000')
  await page.getByRole('button', { name: 'دخول' }).click()
  await expect(page.getByRole('alert')).toContainText('الرمز مش صحيح')
})
