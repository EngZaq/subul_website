import { expect, type Page } from '@playwright/test'

/** Local Mailpit (supabase start) catches every email the local auth server sends. */
const MAILPIT = 'http://127.0.0.1:54324/api/v1'

export const newEmail = () => `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`

export async function codeFor(email: string): Promise<string> {
  for (let i = 0; i < 60; i++) {
    const found = await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:${email}`)}`).then((r) => r.json())
    const id = found.messages?.[0]?.ID
    if (id) {
      const message = await fetch(`${MAILPIT}/message/${id}`).then((r) => r.json())
      const code = String(message.Text || message.HTML).match(/\b(\d{6})\b/)?.[1]
      if (code) return code
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`no sign-in email for ${email}`)
}

export async function signIn(page: Page, email = newEmail()) {
  await page.goto('/start')
  await page.getByLabel('إيميلك').fill(email)
  await page.getByRole('button', { name: 'ابعتلي رمز الدخول' }).click()
  await expect(page.getByLabel('رمز الدخول')).toBeVisible({ timeout: 20_000 })
  await page.getByLabel('رمز الدخول').fill(await codeFor(email))
  await page.getByRole('button', { name: 'دخول' }).click()
  return email
}

/** Answers every onboarding question with "not yet", accepts the suggestion, skips the optional steps. */
export async function finishOnboarding(page: Page, { name = 'زيد', sister = false } = {}) {
  await page.getByLabel('الاسم اللي نناديك فيه').fill(name)
  await page.getByRole('radio', { name: sister ? 'بنت' : 'شب', exact: true }).click()
  await page.getByLabel('رقم الهاتف (واتساب)').fill('0791234567')
  await page.getByRole('button', { name: 'يلا نكمّل' }).click()
  // The letter from Subul shows once, when its text is approved (always, locally).
  await page.getByRole('button', { name: 'يلا نبلّش' }).click()
  const accept = page.getByRole('button', { name: 'تمام، هدول عاداتي' })
  while (!(await accept.isVisible())) {
    const notYet = page.getByRole('radio', { name: 'لسا ما بلّشت' })
    if (await notYet.isVisible()) {
      const heading = await page.getByRole('heading', { level: 1 }).textContent()
      await notYet.click()
      await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(heading ?? '')
    } else await page.waitForTimeout(100)
  }
  await accept.click()
  await page.getByRole('button', { name: 'تمام', exact: true }).click()
  await page.getByRole('button', { name: 'بكتبها بعدين' }).click() // reward
  await page.getByRole('button', { name: 'بكتبها بعدين' }).click() // letter
  // The install step shows on iPhone (and where the browser offers install); elsewhere it skips itself.
  const stayHere = page.getByRole('button', { name: 'بكمّل هون هالمرة' })
  await page.waitForURL(/\/today$/, { timeout: 3000 }).catch(async () => {
    if (await stayHere.isVisible()) await stayHere.click()
  })
}

/**
 * Opening Today after two or more silent days shows «إذا تعثّرت» first. Waits for whichever screen
 * comes, runs `onStumble` there (e.g. to collect its text), and goes back to Today.
 */
export async function pastStumble(page: Page, onStumble?: () => Promise<void>) {
  const stumble = page.getByRole('heading', { level: 1, name: 'إذا تعثّرت' })
  const today = page.getByRole('heading', { name: 'عاداتك' })
  await expect(stumble.or(today)).toBeVisible()
  if (!(await stumble.isVisible())) return
  await onStumble?.()
  await page.getByRole('button', { name: 'رجوع' }).click()
  await expect(today).toBeVisible()
}
