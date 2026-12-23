import { DAY_MS } from '@grnyte/shared/i18n/relativeTime'
import type { ForecastDay, ForecastHour } from '../provider/schema'

export const HOUR = DAY_MS / 24

let rows = 0

/** Rows as a device holds them for one crag in one region, around a moment. */
export function forecastRows(now: string) {
  const at = (offset: number) => new Date(Date.parse(now) + offset).toISOString()

  const hour = (start: string, score: null | number, row: Partial<ForecastHour> = {}): ForecastHour => ({
    at: start,
    humidity: 60,
    rain: 0,
    score,
    temperature: 4,
    wind: 8,
    ...row,
  })

  const link = (of: { area_fk: number } | { block_fk: number }, row: object = {}) => ({
    area_fk: null,
    block_fk: null,
    crag_id: 7,
    created_at: now,
    fixture: 0,
    id: `l-${++rows}`,
    nid: rows,
    recheck_after: at(DAY_MS),
    region_fk: 1,
    ...of,
    ...row,
  })

  const record = (data: unknown, row: object) => ({
    crag_id: 7,
    crag_name: 'Testing Slab',
    created_at: now,
    data: data == null ? null : JSON.stringify(data),
    date: now.slice(0, 10),
    fetched_at: at(-HOUR),
    fixture: 0,
    id: `f-${++rows}`,
    nid: rows,
    refresh_after: at(HOUR),
    region_fk: 1,
    timezone: 'Europe/Zurich',
    ...row,
  })

  const thisHour = `${now.slice(0, 13)}:00:00Z`
  const hourly = (row: object = {}, data: ForecastHour[] | null = [hour(at(-1.5 * HOUR), 2.1), hour(thisHour, 3.4)]) =>
    record(data, { resolution: 'hourly', ...row })

  const daily = (date: string, row: object = {}, data: Partial<ForecastDay> = {}) =>
    record(
      { explanation: null, high: 6, low: -1, score: 3, sunrise: null, sunset: null, ...data },
      { date, resolution: 'daily', ...row },
    )

  return { at, daily, hour, hourly, link }
}
