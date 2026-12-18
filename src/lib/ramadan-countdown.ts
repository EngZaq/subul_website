export type RamadanCountdown =
  | { message: string }
  | { before: 'باقي'; count: number; after: 'أيام لرمضان' | 'يوم لرمضان' }

export function ramadanCountdown(days: number): RamadanCountdown {
  if (days <= 0) return { message: 'رمضان مبارك 🌙' }
  if (days === 1) return { message: 'باقي يوم واحد لرمضان' }
  if (days === 2) return { message: 'باقي يومين لرمضان' }
  return { before: 'باقي', count: days, after: days <= 10 ? 'أيام لرمضان' : 'يوم لرمضان' }
}
