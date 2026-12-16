import { afterEach, describe, expect, it, vi } from 'vitest'
import { drawStoryCard, formatCount, formatDate, line1For, titleFont } from './storyCard'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('story card helpers', () => {
  it('uses the required gender lines', () => {
    expect(line1For('male')).toBe('إنت واحد من')
    expect(line1For('female')).toBe('إنتِ وحدة من')
    expect(line1For(null)).toBe('معك')
  })

  it('formats the count with Western grouped digits', () => {
    expect(formatCount(1240)).toBe('1,240')
  })

  it('uses Thmanyah for titles containing Arabic or Western digits', () => {
    expect(titleFont('ورد 2')).toBe('Thmanyah')
    expect(titleFont('ورد ٢')).toBe('Thmanyah')
    expect(titleFont('ورد الصباح')).toBe('Fouda Naskh')
  })

  it('formats a ward date as the Hijri Umm al-Qura date in Amman', () => {
    expect(formatDate('2026-12-20')).toBe('11 رجب 1448 هـ')
  })

  it('draws the university line only when its server count is at least ten', () => {
    vi.stubGlobal('Path2D', class {
      constructor(readonly path: string) {}
    })

    const draw = (count: number) => {
      const text: string[] = []
      const ctx = {
        direction: 'ltr',
        textAlign: 'left',
        textBaseline: 'alphabetic',
        fillStyle: '',
        font: '',
        fillRect: vi.fn(),
        fillText: (value: string) => text.push(value),
        measureText: () => ({ width: 100 }),
        save: vi.fn(),
        translate: vi.fn(),
        fill: vi.fn(),
        restore: vi.fn(),
      } as unknown as CanvasRenderingContext2D
      drawStoryCard(ctx, {
        title: 'ورد الصباح',
        count: 1240,
        gender: 'male',
        date: '2026-12-20',
        university: { name: 'الجامعة الأردنية', count },
      })
      return text
    }

    expect(draw(9)).not.toContain('من الجامعة الأردنية: 9')
    expect(draw(10)).toContain('من الجامعة الأردنية: 10')
    expect(draw(10)).toContain('إنت واحد من')
  })
})
