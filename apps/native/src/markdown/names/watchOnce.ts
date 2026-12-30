import { changedRows } from '@grnyte/shared/powersync/rows'
import type { AbstractPowerSyncDatabase, WatchedQuery } from '@powersync/common'

type Watch = WatchedQuery<readonly unknown[]>

const watches = new WeakMap<AbstractPowerSyncDatabase, Map<string, Watch>>()

/** One watch per open database and statement, not one per reader: the next one has the answer in its first render. A write
 *  that changes none of its rows keeps `data`. It closes with the database. Its `state` changes in place, so a snapshot takes a value out of it. */
export function watchOnce<Row>(
  database: AbstractPowerSyncDatabase,
  sql: string,
  parameters: readonly string[] = [],
): WatchedQuery<readonly Readonly<Row>[]> {
  const open = watches.get(database) ?? new Map<string, Watch>()
  watches.set(database, open)
  const key = JSON.stringify([sql, parameters])
  const watch =
    open.get(key) ?? database.query<Row>({ parameters: [...parameters], sql }).watch({ comparator: changedRows<Row>() })
  open.set(key, watch)
  return watch as WatchedQuery<readonly Readonly<Row>[]>
}
