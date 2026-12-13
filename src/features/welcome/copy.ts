import type { Month } from '@/lib/journey'

/** «باقي N يوم على رمضان»: Arabic counts 3–10 take the plural «أيام». Null when Ramadan has come. */
export function ramadanCountdown(days: number): { before: string; count: number; after: string } | null {
  if (days <= 0) return null
  return { before: 'باقي', count: days, after: days >= 3 && days <= 10 ? 'أيام على رمضان' : 'يوم على رمضان' }
}

export const STATIONS: { month: Exclude<Month, 'before' | 'after'>; name: string; title: string; line: string }[] = [
  { month: 'rajab', name: 'رجب', title: 'شهر الزرع', line: '3 عادات صغيرة بتختارها إنت.' },
  { month: 'shaban', name: 'شعبان', title: 'شهر السقي', line: 'بتزيد شوي شوي، وإنت اللي بتقرر.' },
  { month: 'ramadan', name: 'رمضان', title: 'شهر الحصاد', line: 'بتدخله جاهز، مش من الصفر.' },
  { month: 'shawwal', name: 'شوال', title: 'شهر الثبات', line: 'عشان ما يروح كل اشي بعد العيد.' },
]
