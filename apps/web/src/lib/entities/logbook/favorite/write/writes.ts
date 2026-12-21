import type * as z from '$lib/components/forms/validation/zod'
import { getPowerSync } from '$lib/sync/powersync/db/db.svelte'
import { write } from '$lib/sync/write/write'
import { mutators } from '$lib/sync/zero/mutators'
import { FAVORITE_TABLE, type favoriteSetArgs } from '@grnyte/shared/entities/logbook/favorite/schema'

/** Saves or clears a favorite: `saved` is the state wanted, so a replay never flips it back. An entity made
 *  offline (a negative nid) is named by its device uuid, which the queue holds the tap behind. */
export async function saveFavorite(args: z.input<typeof favoriteSetArgs>) {
  const { entityId, entityType } = args
  const ref =
    typeof entityId === 'number' && entityId < 0
      ? (
          await getPowerSync().get<{ id: string }>(`select id from ${FAVORITE_TABLE[entityType]} where nid = ?`, [
            entityId,
          ])
        ).id
      : entityId
  return write(mutators.favorites.set({ ...args, entityId: ref }))
}
