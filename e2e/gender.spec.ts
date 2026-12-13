import { expect, test, type Page } from '@playwright/test'
import { codeFor, newEmail } from './support/auth'

/**
 * Brothers and sisters both use the app. A sister walks every screen (sign-in, onboarding, Today, with
 * their error, empty, expanded and offline states) and no masculine-only word may appear anywhere:
 * visible text, accessible names or placeholders.
 */

// Masculine-only forms (second person / imperative) that must never reach a sister. Exact words.
const MASCULINE_ONLY = new Set([
  'أنت', 'إنت', 'بتقدر', 'تقدر', 'بتحب', 'موافق', 'جاهز', 'خلّصت', 'رحت', 'اكتب', 'اكتبه', 'اكتبها', 'اختار',
  'اضغط', 'افتح', 'ادخل', 'كمّل', 'جرّب', 'تأكد', 'استنى', 'ضيف', 'ضيفه', 'شيّك', 'عرّفنا', 'سجّل', 'تسجّل',
  'خفّف', 'غيّر', 'لتغيّر', 'شيل', 'شيلها', 'لتضيف', 'تضيفها', 'تثبت', 'تكافئ', 'توصل', 'تدخل', 'بتتمنى', 'تكون',
  'اطلب', 'حدّث', 'تجاهل', 'مشرفك', 'امسح', 'اعرض',
])

const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
test.use({ userAgent: IPHONE_SAFARI, timezoneId: 'Asia/Amman' })

const seen: { where: string; text: string }[] = []
async function collect(page: Page, where: string) {
  await page.waitForTimeout(300) // let state transitions settle
  const text = await page.evaluate(() => {
    const parts = [document.body.innerText]
    for (const el of document.querySelectorAll('[aria-label],[placeholder],[title]'))
      parts.push(el.getAttribute('aria-label') ?? '', el.getAttribute('placeholder') ?? '', el.getAttribute('title') ?? '')
    return parts.join('\n')
  })
  seen.push({ where, text })
}

function masculineWords(text: string): string[] {
  return text
    .split(/[\s،؟.!:()«»\-—…/]+/)
    .map((w) => w.trim())
    .filter((w) => MASCULINE_ONLY.has(w) || (/^[وف]/.test(w) && MASCULINE_ONLY.has(w.slice(1))))
}

test('a sister never sees masculine-only wording, from sign-in to Today', async ({ page, context }) => {
  test.setTimeout(120_000)
  const email = newEmail()

  // Sign-in (gender unknown: everything neutral), with the iPhone card open and both error messages.
  await page.goto('/start')
  await page.getByText('على الآيفون؟').click()
  await page.getByLabel('إيميلك').fill('not-an-email')
  await page.getByRole('button', { name: 'ابعتلي رمز الدخول' }).click()
  await collect(page, 'sign-in')
  await page.getByLabel('إيميلك').fill(email)
  await page.getByRole('button', { name: 'ابعتلي رمز الدخول' }).click()
  await page.getByLabel('رمز الدخول').fill('000000')
  await page.getByRole('button', { name: 'دخول' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await collect(page, 'code')
  await page.getByLabel('رمز الدخول').fill(await codeFor(email))
  await page.getByRole('button', { name: 'دخول' }).click()

  // Profile (still neutral), first with every validation message showing.
  await page.getByRole('button', { name: 'يلا نكمّل' }).click()
  await collect(page, 'profile')
  await page.getByLabel('الاسم اللي نناديك فيه').fill('فاطمة')
  await page.getByRole('radio', { name: 'بنت', exact: true }).click()
  await page.getByLabel('رقم الهاتف (واتساب)').fill('0791234567')
  // Why we ask for the number: the privacy page opens in place and keeps what was typed.
  await page.getByRole('button', { name: 'ليش بنطلب رقمك؟' }).click()
  await collect(page, 'privacy')
  await page.getByRole('button', { name: 'رجوع' }).click()
  await expect(page.getByLabel('الاسم اللي نناديك فيه')).toHaveValue('فاطمة')
  await page.getByRole('button', { name: 'يلا نكمّل' }).click()

  // The letter from Subul, in its feminine form.
  await expect(page.getByRole('button', { name: 'يلا نبلّش' })).toBeEnabled()
  await collect(page, 'letter from Subul')
  await page.getByRole('button', { name: 'يلا نبلّش' }).click()

  // Questions (all answered "not yet").
  const accept = page.getByRole('button', { name: 'تمام، هدول عاداتي' })
  while (!(await accept.isVisible())) {
    const notYet = page.getByRole('radio', { name: 'لسا ما بلّشت' })
    if (!(await notYet.isVisible())) { await page.waitForTimeout(100); continue }
    await collect(page, 'question')
    const heading = await page.getByRole('heading', { level: 1 }).textContent()
    await notYet.click()
    await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(heading ?? '')
  }
  // Open the first habit's level choices, and raise it so Today has a habit with level options.
  await page.locator('li [aria-expanded]').first().click()
  await collect(page, 'habits')
  await page.locator('li').first().getByRole('radio').nth(1).click()
  await accept.click()
  await collect(page, 'anchor')
  await page.getByRole('button', { name: 'تمام', exact: true }).click()
  await page.getByLabel('مكافأتك').fill('قهوة مع صاحبتي')
  await collect(page, 'reward')
  await page.getByRole('button', { name: 'احفظ وعدي' }).click()
  await collect(page, 'letter')
  await page.getByRole('button', { name: 'بكتبها بعدين' }).click()
  await collect(page, 'install')
  await page.getByRole('button', { name: 'بكمّل هون هالمرة' }).click()

  // Today: fresh, with a prayer picker and habit options open, offline, then hard day.
  await expect(page).toHaveURL(/\/today$/)
  await expect(page.getByRole('checkbox').first()).toBeVisible()
  await collect(page, 'today')
  await page.getByRole('button', { name: /^الفجر/ }).click()
  await collect(page, 'today: prayer picker')
  await page.getByRole('radiogroup', { name: 'صلاة الفجر' }).getByRole('radio', { name: 'معذورة' }).click()
  await page.locator('li [aria-expanded]').first().click()
  await collect(page, 'today: habit options')
  await context.setOffline(true)
  await page.getByRole('checkbox').first().click()
  await collect(page, 'today: offline')
  await context.setOffline(false)
  await page.getByRole('button', { name: /^اليوم صعب؟/ }).click()
  await expect(page.getByText('يومك محفوظ')).toBeVisible()
  await collect(page, 'today: kept')

  const found = seen.flatMap(({ where, text }) => masculineWords(text).map((w) => `${where}: ${w}`))
  expect(found, 'masculine-only words shown to a sister').toEqual([])
  // And she is addressed in the feminine where wording must address her.
  expect(seen.find((s) => s.where === 'anchor')?.text).toContain('تسجّلي')
  expect(seen.find((s) => s.where === 'letter')?.text).toContain('اكتبي')
})

test('the word list really catches masculine forms (guards the test above)', () => {
  expect(masculineWords('اليوم صعب؟ خفّف للحد الأدنى')).toEqual(['خفّف'])
  expect(masculineWords('اكتب لحالك، وجرّب كمان مرة')).toEqual(['اكتب', 'وجرّب'])
  expect(masculineWords('اليوم صعب؟ خفّفي للحد الأدنى. نجرّب كمان مرة')).toEqual([])
})
