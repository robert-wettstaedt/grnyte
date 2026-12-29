/** The app's only way to CondiCaster, so fixture mode here covers every call. */
import { env } from '$env/dynamic/private'
import type * as z from '@grnyte/shared/forms/zod'
import { cragFixture, dailyFixture, hourlyFixture, noCragFixture } from './fixtures'
import { refusalOf } from './refusal'
import {
  CONDICASTER_API,
  condicasterHeaders,
  dailyAnswer,
  hourlyAnswer,
  lookupAnswer,
  type ForecastDay,
  type ForecastHour,
} from './schema'

export type Answer<T> = { ok: false; retryAt: Date | null } | { ok: true; value: T }

const LOOKUP_RADIUS_KM = 10
/** A refresh is a lookup and then records side by side, and the device gives up on a write after 15 seconds. */
const TIMEOUT_MS = 4000
/** The allowance is per day, so no wait is longer. */
const RETRY_MAX_MS = 24 * 60 * 60 * 1000

const RECORDS = {
  daily: { answer: dailyAnswer, fixture: dailyFixture },
  hourly: { answer: hourlyAnswer, fixture: hourlyFixture },
}

export type Resolution = keyof typeof RECORDS

export const fixtureMode = () => env.CONDICASTER_FIXTURES === '1'

/** One crag-local day (`YYYY-MM-DD`) of a CondiCaster crag. */
export function conditions(cragId: number, date: string, resolution: Resolution) {
  const { answer, fixture } = RECORDS[resolution]
  return ask<ForecastDay | ForecastHour[]>(
    answer,
    `/crags/${encodeURIComponent(cragId)}/conditions?${new URLSearchParams({ date, resolution })}`,
    () => fixture(date),
  )
}

/** The nearest CondiCaster crag. Callers pass a grid cell's centre, never a stored location. */
export const lookup = (centre: { lat: number; long: number }) =>
  ask(
    lookupAnswer,
    `/crags?${new URLSearchParams({
      lat: String(centre.lat),
      limit: '1',
      lon: String(centre.long),
      radius_km: String(LOOKUP_RADIUS_KM),
    })}`,
    () => (centre.lat < 0 ? noCragFixture : cragFixture),
  )

async function ask<T>(answer: z.ZodMiniType<T>, path: string, fixture: () => unknown): Promise<Answer<T>> {
  if (fixtureMode()) return { ok: true, value: answer.parse(fixture()) }

  // The path stays out of the log: a lookup's holds the cell centre.
  const failed = (reason: unknown, retryAt: Date | null = null) => {
    console.error('[forecast] CondiCaster call failed:', reason)
    return { ok: false, retryAt } as const
  }

  const key = env.CONDICASTER_API_KEY
  if (!key) return failed('CONDICASTER_API_KEY is not set')

  try {
    const response = await fetch(`${CONDICASTER_API}${path}`, {
      headers: condicasterHeaders(key),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!response.ok) return failed(refusalOf(response), response.status === 429 ? retryAtOf(response) : null)
    const parsed = answer.safeParse(await response.json())
    return parsed.success
      ? { ok: true, value: parsed.data }
      : failed(parsed.error.issues.map((issue) => issue.path.join('.')))
  } catch (cause) {
    return failed(cause instanceof Error ? cause.name : 'unknown')
  }
}

/** HTTP allows seconds or a date, and CondiCaster's docs do not say which. */
function retryAtOf(response: Response): Date | null {
  const header = response.headers.get('retry-after') ?? ''
  const at = /^\d+$/.test(header) ? Date.now() + Number(header) * 1000 : Date.parse(header)
  return Number.isNaN(at) ? null : new Date(Math.min(at, Date.now() + RETRY_MAX_MS))
}
