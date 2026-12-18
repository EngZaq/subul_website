import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { HabitEmptyState } from './habit-empty-state'

describe('HabitEmptyState', () => {
  it('shows the calm message without a dead action button', () => {
    const markup = renderToStaticMarkup(<HabitEmptyState />)

    expect(markup).toContain('role="status"')
    expect(markup).toContain('قائمة العادات عم تتجهّز. ارجع كمان شوي.')
    expect(markup).not.toContain('<button')
  })
})
