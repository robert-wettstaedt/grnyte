import { dev } from '$app/environment'
import type { ForecastLink, ForecastRecord } from '$lib/sync/zero/zql-schema.gen'
import { DAY_MS, isoDayIn, isTimezone } from '@grnyte/shared/i18n/relativeTime'
import type { ForecastDay, ForecastHour } from '../provider/schema'
import type { Forecast } from './dto'

const HOUR_MS = DAY_MS / 24
const isoDay = (at: number) => new Date(at).toISOString().slice(0, 10)

/** What fixture mode wrote counts as absent outside development. */
export const usable = (row: { fixture: boolean }) => dev || !row.fixture

export function toForecast(link: ForecastLink | undefined, records: ForecastRecord[], now: number): Forecast {
  const known = records.at(0)
  const timezone = known?.timezone != null && isTimezone(known.timezone) ? known.timezone : 'UTC'
  const today = isoDayIn(new Date(now), timezone)
  const current = records.map((record) => ({ ...record, day: isoDay(record.date) })).filter(({ day }) => day >= today)

  const hourly = current.find(({ day, resolution }) => resolution === 'hourly' && day === today)
  const daily = current.filter(({ resolution }) => resolution === 'daily').toSorted((a, b) => a.date - b.date)
  const fetched = daily.filter(({ data }) => data != null)
  const hours = (hourly?.data ?? []) as ForecastHour[]

  const unmatched = link == null || link.recheckAfter <= now
  const crag = link?.cragId != null
  const summary = unmatched || (crag && !isFresh(hourly, now))
  const cards = [0, 1, 2].map((ahead) => isoDay(Date.parse(today) + ahead * DAY_MS))

  return {
    crag: known?.cragName,
    current: hours.find(({ at }) => Date.parse(at) <= now && now < Date.parse(at) + HOUR_MS),
    days: fetched.map(({ data, day }) => ({ ...(data as ForecastDay), date: day })),
    daysFetchedAt: oldest(fetched),
    due: {
      detail:
        summary ||
        (crag &&
          !cards.every((card) =>
            isFresh(
              daily.find(({ day }) => day === card),
              now,
            ),
          )),
      summary,
    },
    hours,
    hoursFetchedAt: hourly?.fetchedAt ?? undefined,
    timezone,
  }
}

const isFresh = (record: Pick<ForecastRecord, 'refreshAfter'> | undefined, now: number) =>
  record != null && record.refreshAfter > now

const oldest = (records: ForecastRecord[]) => {
  const times = records.flatMap(({ fetchedAt }) => fetchedAt ?? [])
  return times.length === 0 ? undefined : Math.min(...times)
}
