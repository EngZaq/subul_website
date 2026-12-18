import type { Month } from '@/lib/journey'

export const STATIONS: { month: Exclude<Month, 'before' | 'after'>; name: string; title: string; line: string }[] = [
  { month: 'rajab', name: 'رجب', title: 'شهر الزرع', line: '3 عادات صغيرة بتختارها إنت.' },
  { month: 'shaban', name: 'شعبان', title: 'شهر السقي', line: 'بتزيد شوي شوي، وإنت اللي بتقرر.' },
  { month: 'ramadan', name: 'رمضان', title: 'شهر الحصاد', line: 'بتدخله جاهز، مش من الصفر.' },
  { month: 'shawwal', name: 'شوال', title: 'شهر الثبات', line: 'عشان ما يروح كل اشي بعد العيد.' },
]
