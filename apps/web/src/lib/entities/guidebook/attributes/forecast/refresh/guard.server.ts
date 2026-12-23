import { readRegionSettings } from '$lib/entities/membership/region/settings/settings'
import { pinnedTx, type Tx } from '$lib/infra/db/connection/pinned.server'
import { areas, blocks, regions } from '$lib/infra/db/schema/schema'
import { and, eq, isNull, sql, TransactionRollbackError } from 'drizzle-orm'

/** The area or block a refresh was accepted for, in the region it was in then. */
export interface Place {
  id: number
  kind: 'area' | 'block'
  regionFk: number
}

/** Runs `write` in a transaction of its own, if the region's forecast is still on and the place still in it. The
 *  share lock holds off a switch-off and an operator's move, which both delete the region's forecast. Undefined
 *  when it did not run, or rolled itself back. */
export const whileOn = <T>(place: Place, write: (tx: Tx) => Promise<T>): Promise<T | undefined> =>
  pinnedTx(async (tx) => {
    // An operator's move can hold the region for minutes, and ten waiting refreshes would take the whole pool.
    await tx.execute(sql`set local lock_timeout = '2s'`)
    const [region] = await tx
      .select({ settings: regions.settings })
      .from(regions)
      .where(eq(regions.id, place.regionFk))
      .for('share')
    if (region == null || !readRegionSettings(region.settings).settings.forecast) return undefined

    // Its own statement: read with the lock, it would still show the place where it was before the move.
    const table = place.kind === 'area' ? areas : blocks
    const [still] = await tx
      .select({ id: table.id })
      .from(table)
      .where(and(eq(table.id, place.id), eq(table.regionFk, place.regionFk), isNull(table.deletedAt)))
    return still == null ? undefined : write(tx)
  }).catch((cause) => {
    if (cause instanceof TransactionRollbackError) return undefined
    throw cause
  })
