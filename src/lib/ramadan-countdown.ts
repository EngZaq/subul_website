export type RamadanCountdown =
  | { message: string }
  | { before: 'باقي'; count: number; after: 'أيام على رمضان' | 'يوم على رمضان' }

export function ramadanCountdown(days: number): RamadanCountdown {
  if (days <= 0) return { message: 'رمضان مبارك 🌙' }
  if (days === 1) return { message: 'باقي يوم واحد على رمضان' }
  if (days === 2) return { message: 'باقي يومين على رمضان' }
  return { before: 'باقي', count: days, after: days <= 10 ? 'أيام على رمضان' : 'يوم على رمضان' }
}
