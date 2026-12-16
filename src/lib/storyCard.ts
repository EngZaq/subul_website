export type StoryGender = 'male' | 'female' | null

export interface StoryCardData {
  title: string
  count: number
  gender: StoryGender
  date: string
  university?: { name: string; count: number }
}

export const STORY_DOMAIN = 'subul.app'

const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
const MONTHS = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول']

const X = 540
const PAPER = '#F2F1EA'
const NAVY = '#133E6D'
const MUTED = '#9AA8B8'
const GROWTH = '#4CB383'
const GOLD = '#D9AE57'
const SKY = '#89C6D1'

export function line1For(gender: StoryGender): string {
  if (gender === 'male') return 'إنت واحد من'
  if (gender === 'female') return 'إنتِ وحدة من'
  return 'معك'
}

export function formatCount(n: number): string {
  return new Intl.NumberFormat('en-US').format(n)
}

export function formatDate(date: string): string {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!parts) throw new RangeError('Ward date must be YYYY-MM-DD')
  const year = Number(parts[1])
  const month = Number(parts[2])
  const day = Number(parts[3])
  const dateAtUtc = new Date(Date.UTC(year, month - 1, day))
  if (
    dateAtUtc.getUTCFullYear() !== year
    || dateAtUtc.getUTCMonth() !== month - 1
    || dateAtUtc.getUTCDate() !== day
  ) {
    throw new RangeError('Ward date is invalid')
  }
  return `${DAYS[dateAtUtc.getUTCDay()]} ${day} ${MONTHS[month - 1]}`
}

export function titleFont(title: string): 'Fouda Naskh' | 'Thmanyah' {
  return /[0-9٠-٩]/.test(title) ? 'Thmanyah' : 'Fouda Naskh'
}

function splitTitleAtNearestSpace(title: string): [string, string] | null {
  const midpoint = title.length / 2
  const spaces = [...title.matchAll(/\s+/g)]
  if (spaces.length === 0) return null
  const split = spaces.reduce((nearest, current) => (
    Math.abs((current.index ?? 0) - midpoint) < Math.abs((nearest.index ?? 0) - midpoint)
      ? current
      : nearest
  ))
  const index = split.index ?? 0
  const first = title.slice(0, index).trim()
  const second = title.slice(index + split[0].length).trim()
  return first && second ? [first, second] : null
}

function setFont(ctx: CanvasRenderingContext2D, family: string, size: number) {
  ctx.font = `${size}px "${family}"`
}

export function drawStoryCard(ctx: CanvasRenderingContext2D, data: StoryCardData): void {
  ctx.direction = 'rtl'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  ctx.fillStyle = NAVY
  ctx.fillRect(0, 0, 1080, 1920)

  setFont(ctx, 'Fouda Naskh', 56)
  ctx.fillStyle = PAPER
  ctx.fillText('سُبُل', X, 320)

  setFont(ctx, 'Thmanyah', 32)
  ctx.fillStyle = MUTED
  ctx.fillText(formatDate(data.date), X, 416)

  const family = titleFont(data.title)
  setFont(ctx, family, 88)
  ctx.fillStyle = PAPER
  if (ctx.measureText(data.title).width > 960) {
    setFont(ctx, family, 72)
    if (ctx.measureText(data.title).width > 960) {
      const split = splitTitleAtNearestSpace(data.title)
      if (!split || split.some((line) => ctx.measureText(line).width > 960)) {
        throw new RangeError('Ward title cannot fit the specified story-card layout')
      }
      ctx.fillText(split[0], X, 474)
      ctx.fillText(split[1], X, 568)
    } else {
      ctx.fillText(data.title, X, 520)
    }
  } else {
    ctx.fillText(data.title, X, 520)
  }

  ctx.save()
  ctx.translate(290, 620)
  ctx.fillStyle = SKY
  ctx.fill(new Path2D('M476 286 C420 278, 376 294, 336 312 C304 326, 276 332, 248 318 C278 346, 314 340, 348 324 C386 306, 424 294, 476 298 Z'))
  ctx.fillStyle = GROWTH
  ctx.fill(new Path2D('M244 330 L254 330 L254 114 L244 114 Z'))
  ctx.fill(new Path2D('M244 276 C198 276, 168 250, 168 220 C206 220, 244 244, 244 276 Z'))
  ctx.fill(new Path2D('M254 244 C300 244, 330 218, 330 188 C292 188, 254 212, 254 244 Z'))
  ctx.fill(new Path2D('M244 202 C204 202, 180 180, 180 156 C212 156, 244 176, 244 202 Z'))
  ctx.fill(new Path2D('M254 172 C294 172, 318 150, 318 126 C286 126, 254 146, 254 172 Z'))
  ctx.fillStyle = GOLD
  ctx.fill(new Path2D('M249 72 A24 24 0 1 0 249 120 A24 24 0 1 0 249 72 Z'))
  ctx.restore()

  setFont(ctx, 'Thmanyah', 48)
  ctx.fillStyle = PAPER
  ctx.fillText(line1For(data.gender), X, 1080)

  setFont(ctx, 'Thmanyah', 180)
  ctx.fillStyle = GOLD
  ctx.fillText(formatCount(data.count), X, 1210)

  setFont(ctx, 'Thmanyah', 48)
  ctx.fillStyle = PAPER
  ctx.fillText('أتمّوا هالورد', X, 1350)

  if (data.university && data.university.count >= 10) {
    const universityText = `من ${data.university.name}: ${data.university.count}`
    setFont(ctx, 'Thmanyah', 36)
    if (ctx.measureText(universityText).width > 960) setFont(ctx, 'Thmanyah', 30)
    ctx.fillStyle = GROWTH
    ctx.fillText(universityText, X, 1424)
  }

  setFont(ctx, 'Thmanyah', 28)
  ctx.fillStyle = MUTED
  ctx.fillText(STORY_DOMAIN, X, 1520)
}
