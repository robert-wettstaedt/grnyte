import { localIsoDay } from '@grnyte/shared/i18n/relativeTime'
import type { SheetValueProps } from '../sheet/sheet'

export type DateFieldProps = SheetValueProps<string> & {
  /** The last day that can be picked, as an ISO day. */
  max?: string
}

/** Noon where the phone is: far enough from midnight that no time zone or summer time moves the day. */
export const noonOf = (day: string) => new Date(`${day}T12:00:00`)

/** The day picked on Android, which comes in UTC. */
export const pickedDay = (date: Date) => date.toISOString().slice(0, 10)

/** Where a date starts: today, or the last day that can be picked. ISO days sort as text. */
export function startDay(max: string | undefined, now = new Date()) {
  const today = localIsoDay(now)
  return max != null && max < today ? max : today
}
