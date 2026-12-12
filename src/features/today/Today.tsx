import { Screen } from '@/components/screen'
import type { MyHabit, Profile } from '@/lib/data'
import { daysToRamadan, journeyDay } from '@/lib/journey'
import { localDay, localHour } from '@/lib/time'

export function greeting(hour: number): string {
  if (hour < 4) return 'ليلة طيبة'
  if (hour < 12) return 'صباح الخير'
  return 'مساء الخير'
}

export function Today({ profile, habits }: { profile: Profile; habits: MyHabit[] }) {
  const today = localDay(profile.timezone)
  const started = habits.map((h) => h.startedOn).sort()[0] ?? today
  const day = journeyDay(started, today)
  const toRamadan = daysToRamadan(today)
  return (
    <Screen>
      <header className="flex flex-col gap-1 pt-4">
        <p className="text-sm text-muted">
          {greeting(localHour(profile.timezone))}، {profile.display_name}
        </p>
        <h1 className="flex items-baseline gap-2 text-ink">
          <span className="font-display text-heading">اليوم</span>
          <span className="num text-day leading-none">{day}</span>
          <span className="font-display text-heading">من رحلتك</span>
        </h1>
        {toRamadan > 0 && (
          <p className="text-sm text-muted">
            باقي على رمضان <span className="num">{toRamadan}</span> يوم
          </p>
        )}
      </header>
    </Screen>
  )
}
