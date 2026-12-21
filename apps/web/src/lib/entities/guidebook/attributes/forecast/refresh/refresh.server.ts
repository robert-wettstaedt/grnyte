import { stringifyError } from '$lib/infra/logging/capture/stringify'
import { logServerFailure } from '$lib/infra/logging/failure.server'
import { isoDayIn } from '@grnyte/shared/i18n/relativeTime'
import { cardDays } from '../model/dto'
import type { Place } from './guard.server'
import { matchOf } from './match.server'
import { refreshRecord } from './record.server'

/** Makes the place's forecast fresh: today's hours, and with `detail` the day cards of three days. Never throws:
 *  the page keeps what it has. */
export async function refreshForecast(place: Place, detail: boolean): Promise<void> {
  try {
    const crag = await matchOf(place)
    if (crag == null) return

    const today = isoDayIn(new Date(), crag.timezone ?? 'UTC')
    const cards = detail ? cardDays(today) : []
    const ended = await Promise.allSettled([
      refreshRecord(place, crag, today, 'hourly'),
      ...cards.map((day) => refreshRecord(place, crag, day, 'daily')),
    ])
    for (const end of ended) if (end.status === 'rejected') throw end.reason
  } catch (cause) {
    // Not left to `drainAfterCommit`: it prints a database error with its parameters, the cell among them.
    const reason = stringifyError(cause)
    console.error('[forecast] refresh failed:', reason)
    await logServerFailure('forecast', reason)
  }
}
