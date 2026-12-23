import { favoriteQueue } from '@grnyte/shared/entities/logbook/favorite/queue'
import { FAVORITE_TABLE, type FavoriteEntityType } from '@grnyte/shared/entities/logbook/favorite/schema'
import { callerUser, enqueue } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'

/** Saves or clears a favorite, offline too. `saved` is the state wanted, so a resend never flips it back. */
export async function saveFavorite(
  db: AbstractPowerSyncDatabase,
  account: string,
  { entityId, entityType, saved }: { entityId: number; entityType: FavoriteEntityType; saved: boolean },
): Promise<void> {
  const { nid } = await callerUser(db, account)
  // A row made offline (a negative nid) goes by its device id, as in the PWA: the server never learns the nid.
  const ref =
    entityId < 0
      ? (await db.get<{ id: string }>(`select id from ${FAVORITE_TABLE[entityType]} where nid = ?`, [entityId])).id
      : entityId
  await enqueue(db, 'favorites.set', favoriteQueue, { entityId: ref, entityType, saved, userId: nid }, account)
}
