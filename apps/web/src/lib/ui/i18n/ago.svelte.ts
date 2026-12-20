import { getLocale } from '$lib/paraglide/runtime'
import { now } from '$lib/ui/device/now.svelte'
import { formatDay, formatDayDate, formatMomentDate, formatUploadedAt } from './relativeTime'

/** A moment as "5 minutes ago" in the reader's locale, redrawn as the shared clock ticks. */
export const timeAgo = (timestamp: number): string => formatUploadedAt(timestamp, now(), getLocale())

/** A date-only value as "yesterday" in the reader's locale, redrawn as the shared clock ticks. */
export const dayAgo = (timestamp: number): string => formatDay(timestamp, now(), getLocale())

/** A moment's date, the year only when it is not this one, redrawn as the shared clock ticks. */
export const momentDate = (timestamp: number): string => formatMomentDate(timestamp, now(), getLocale())

/** A date-only value as a date, never "yesterday", its year redrawn as the shared clock ticks. */
export const dayDate = (timestamp: number): string => formatDayDate(timestamp, now(), getLocale())
