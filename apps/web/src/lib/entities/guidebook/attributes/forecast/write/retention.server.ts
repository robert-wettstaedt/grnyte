import { pinnedTx } from '$lib/infra/db/connection/pinned.server'
import { forecastRecords, forecastUsage } from '$lib/infra/db/schema/schema'
import { DAY_MS } from '@grnyte/shared/i18n/relativeTime'
import { and, isNull, lt, lte, or } from 'drizzle-orm'
import { usageDay } from '../refresh/budget.server'

/** Drop the forecast of days that are over everywhere, and the request counts of earlier UTC days, unless one still
 *  holds its region off. */
export const sweepForecast = async (now: number): Promise<number> =>
  pinnedTx(async (tx) => {
    // West of UTC a crag is still on yesterday.
    const records = await tx.delete(forecastRecords).where(lt(forecastRecords.date, usageDay(now - DAY_MS)))
    const usage = await tx
      .delete(forecastUsage)
      .where(
        and(
          lt(forecastUsage.day, usageDay(now)),
          or(isNull(forecastUsage.retryAfter), lte(forecastUsage.retryAfter, new Date(now))),
        ),
      )
    return records.count + usage.count
  })
