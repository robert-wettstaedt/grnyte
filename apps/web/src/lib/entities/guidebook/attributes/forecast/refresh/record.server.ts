import type { Tx } from '$lib/infra/db/connection/pinned.server'
import { forecastCells, forecastRecords } from '$lib/infra/db/schema/schema'
import { DAY_MS } from '@grnyte/shared/i18n/relativeTime'
import { and, eq, lte } from 'drizzle-orm'
import { conditions, fixtureMode, type Resolution } from '../provider/condicaster.server'
import type { CondicasterCrag } from '../provider/schema'
import { CLAIM_MS, holdOff, spend } from './budget.server'
import { whileOn, type Place } from './guard.server'

const FRESH_MS = { daily: DAY_MS, hourly: DAY_MS / 4 }

/** Fetches one day of the crag for the region, unless its row is fresh or someone else is fetching it. */
export async function refreshRecord(place: Place, crag: CondicasterCrag, date: string, resolution: Resolution) {
  const key = { cragId: crag.id, date, regionFk: place.regionFk, resolution }
  const claimed = await whileOn(place, (tx) => claim(tx, crag, key))
  if (!claimed) return

  const answer = await conditions(crag.id, date, resolution)
  await whileOn(place, async (tx) => {
    if (!answer.ok) return holdOff(tx, place.regionFk, answer.retryAt)
    const now = Date.now()
    await tx
      .update(forecastRecords)
      .set({
        cragName: crag.name,
        data: answer.value,
        fetchedAt: new Date(now),
        fixture: fixtureMode(),
        refreshAfter: new Date(now + FRESH_MS[resolution]),
        timezone: crag.timezone,
      })
      .where(
        and(
          eq(forecastRecords.regionFk, key.regionFk),
          eq(forecastRecords.cragId, key.cragId),
          eq(forecastRecords.date, key.date),
          eq(forecastRecords.resolution, key.resolution),
        ),
      )
  })
}

/** Whether this refresh is the one to fetch the record: claimed and paid for. */
async function claim(
  tx: Tx,
  crag: CondicasterCrag,
  key: Pick<typeof forecastRecords.$inferInsert, 'cragId' | 'date' | 'regionFk' | 'resolution'>,
) {
  // The match goes with the region's cells when an area beneath the place moves away.
  const [matched] = await tx
    .select({ id: forecastCells.id })
    .from(forecastCells)
    .where(and(eq(forecastCells.regionFk, key.regionFk), eq(forecastCells.cragId, key.cragId)))
    .limit(1)
  if (matched == null) return false

  const refreshAfter = new Date(Date.now() + CLAIM_MS)
  const claimed = await tx
    .insert(forecastRecords)
    .values({
      cragId: key.cragId,
      cragName: crag.name,
      date: key.date,
      fixture: fixtureMode(),
      refreshAfter,
      regionFk: key.regionFk,
      resolution: key.resolution,
      timezone: crag.timezone,
    })
    .onConflictDoUpdate({
      set: { refreshAfter },
      setWhere: lte(forecastRecords.refreshAfter, new Date()),
      target: [forecastRecords.regionFk, forecastRecords.cragId, forecastRecords.date, forecastRecords.resolution],
    })
    .returning({ id: forecastRecords.id })
  if (claimed.length === 0) return false
  await spend(tx, key.regionFk)
  return true
}
