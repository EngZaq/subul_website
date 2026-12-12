import { describe, expect, it } from 'vitest'
import { g } from './gender'

describe('gendered wording', () => {
  it('picks the form by the profile', () => {
    expect(g('male', 'اكتب', 'اكتبي')).toBe('اكتب')
    expect(g('female', 'اكتب', 'اكتبي')).toBe('اكتبي')
  })
})
