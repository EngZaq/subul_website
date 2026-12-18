import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { clearLocalPreviewDate, getLocalPreviewDate, isValidPreviewDate, setLocalPreviewDate } from '@/lib/preview-date'
import { localDay } from '@/lib/time'

const PRESETS = [
  { date: '2027-01-15', label: 'شعبان' },
  { date: '2027-02-08', label: 'أول رمضان' },
  { date: '2027-02-28', label: 'العشر الأواخر' },
]

export function PreviewDateControl({ timezone }: { timezone: string }) {
  if (import.meta.env.MODE !== 'development' && import.meta.env.MODE !== 'preview') return null
  return <DevelopmentPreviewDateControl timezone={timezone} />
}

function DevelopmentPreviewDateControl({ timezone }: { timezone: string }) {
  const [date, setDate] = useState(() => getLocalPreviewDate() ?? localDay(timezone))
  const [error, setError] = useState('')
  const activeDate = getLocalPreviewDate()

  function applyDate() {
    if (!isValidPreviewDate(date)) {
      setError('اختار تاريخًا صحيحًا.')
      return
    }
    try {
      setLocalPreviewDate(date)
      window.location.reload()
    } catch {
      setError('ما قدرنا نحفظ تاريخ المعاينة في المتصفح.')
    }
  }

  function clearDate() {
    try {
      clearLocalPreviewDate()
      window.location.reload()
    } catch {
      setError('ما قدرنا نمسح تاريخ المعاينة من المتصفح.')
    }
  }

  return (
    <>
      <aside className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4" aria-label="معاينة محلية">
        <div>
          <h2 className="text-base text-ink">معاينة محلية للتاريخ</h2>
          <p className="text-sm text-muted">
            بتغيّر عرض الموسم فقط؛ تسجيلات الصلاة والعادات بتضل على تاريخ اليوم الحقيقي.
          </p>
        </div>
        <label className="flex flex-col gap-2 text-sm text-muted">
          اختار يوم المعاينة
          <input
            type="date"
            value={date}
            onChange={(event) => {
              setDate(event.target.value)
              setError('')
            }}
            className="min-h-12 rounded-input border border-line bg-paper px-3 text-base text-text outline-none focus-visible:ring-2 focus-visible:ring-sky-strong"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <Button
              key={preset.date}
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={date === preset.date}
              onClick={() => setDate(preset.date)}
            >
              {preset.label}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="lg" onClick={applyDate}>طبّق المعاينة</Button>
        </div>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      </aside>
      {activeDate && (
        <div className="fixed inset-x-0 bottom-0 z-50 flex min-h-14 items-center justify-between gap-3 border-t border-line bg-surface px-4 py-2 shadow-lg">
          <p role="status" className="text-sm text-text">
            تاريخ تجريبي: <span className="num">{activeDate}</span>
          </p>
          <Button type="button" size="sm" variant="outline" onClick={clearDate}>
            رجّع تاريخ الجهاز
          </Button>
        </div>
      )}
    </>
  )
}
