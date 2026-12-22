import { buildCollections, type Collections } from '@grnyte/shared/powersync/collections'
import type { PowerSyncDatabase } from '@powersync/web'
import { getPowerSync, registerCollections } from '../db/db.svelte'

let built: undefined | { collections: Collections; database: PowerSyncDatabase }

/** One collection per synced table, on the signed-in account's database; rebuilt when the account changes. */
export function collections(): Collections {
  const database = getPowerSync()
  if (built?.database !== database) {
    const made = buildCollections(database)
    built = { collections: made, database }
    const all = Object.values(made)
    registerCollections(database, () => all.map((collection) => collection.utils.getMeta().trackedTableName))
  }
  return built.collections
}
