import { Share, SquarePlus } from 'lucide-react'

/** The three iPhone steps, with the real Safari icons so people can find them. */
export function IosInstallSteps() {
  return (
    <ol className="flex flex-col gap-3 text-base text-text">
      <li className="flex items-center gap-3">
        <span className="num flex size-8 shrink-0 items-center justify-center rounded-pill bg-paper text-sm text-ink">1</span>
        <span className="flex-1">
          اضغط زر المشاركة <Share aria-label="مشاركة" className="inline size-5 align-text-bottom text-sky-strong" /> تحت بسفاري
        </span>
      </li>
      <li className="flex items-center gap-3">
        <span className="num flex size-8 shrink-0 items-center justify-center rounded-pill bg-paper text-sm text-ink">2</span>
        <span className="flex-1">
          اختار «إضافة إلى الشاشة الرئيسية» <SquarePlus aria-hidden className="inline size-5 align-text-bottom text-sky-strong" />
        </span>
      </li>
      <li className="flex items-center gap-3">
        <span className="num flex size-8 shrink-0 items-center justify-center rounded-pill bg-paper text-sm text-ink">3</span>
        <span className="flex-1">افتح سُبُل من الشاشة الرئيسية، ومن هناك كمّل</span>
      </li>
    </ol>
  )
}
