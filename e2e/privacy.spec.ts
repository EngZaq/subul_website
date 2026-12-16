import { expect, test } from '@playwright/test'
import { finishOnboarding, signIn } from './support/auth'

test('deleting the account takes two steps, signs out, and leaves nothing behind', async ({ page }) => {
  const email = await signIn(page)
  await finishOnboarding(page)
  await expect(page).toHaveURL(/\/today$/)

  await page.goto('/privacy')
  await page.getByRole('button', { name: 'احذف حسابي', exact: true }).click()
  await page.getByRole('button', { name: 'نعم، احذف حسابي' }).click()
  await expect(page).toHaveURL(/\/start$/)

  // The same email is a brand-new person now: onboarding starts from the beginning.
  await signIn(page, email)
  await expect(page.getByLabel('الاسم اللي نناديك فيه')).toBeVisible({ timeout: 20_000 })
})
