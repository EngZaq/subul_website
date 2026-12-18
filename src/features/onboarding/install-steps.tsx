import type { ReactNode } from 'react'

/** Our own drawn icons (no Apple screenshots): a box with an arrow, and a square with a plus. */
const svg = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, className: 'inline size-6 align-middle text-sky-strong' } as const
export const ShareGlyph = () => (
  <svg {...svg}><path d="M12 15V4M8.5 7.5 12 4l3.5 3.5M7 10H6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" /></svg>
)
export const AddHomeGlyph = () => (
  <svg {...svg}><rect x="4" y="4" width="16" height="16" rx="3.5" /><path d="M12 8.5v7M8.5 12h7" /></svg>
)
export const MenuDotsGlyph = () => (
  <svg {...svg} fill="currentColor" stroke="none"><circle cx="12" cy="5.5" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="12" cy="18.5" r="1.6" /></svg>
)

export function Steps({ items }: { items: ReactNode[] }) {
  return (
    <ol className="flex flex-col gap-3 text-base text-text">
      {items.map((item, i) => (
        <li key={i} className="flex items-center gap-3">
          <span className="num flex size-8 shrink-0 items-center justify-center rounded-pill bg-paper text-sm text-ink">{i + 1}</span>
          <span className="flex-1">{item}</span>
        </li>
      ))}
    </ol>
  )
}

/** The three iPhone Safari steps. Neutral wording: also shown before sign-in. */
export function IosInstallSteps() {
  return (
    <Steps items={[
      <>اضغط زر المشاركة <ShareGlyph /> تحت بسفاري</>,
      <>اختار «إضافة إلى الشاشة الرئيسية» <AddHomeGlyph /> <span dir="ltr" className="text-muted">Add to Home Screen</span></>,
      <>اضغط «إضافة» <span dir="ltr" className="text-muted">Add</span></>,
    ]} />
  )
}

export function AndroidMenuSteps() {
  return (
    <Steps items={[
      <>افتح قائمة المتصفح <MenuDotsGlyph /> فوق</>,
      <>اختار «تثبيت التطبيق» <span dir="ltr" className="text-muted">Install app</span></>,
      <>اضغط «تثبيت»</>,
    ]} />
  )
}
