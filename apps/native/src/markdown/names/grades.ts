import type { MarkdownGrade } from '@grnyte/shared/markdown/remark-grades'
import type { AbstractPowerSyncDatabase, WatchedQuery } from '@powersync/common'
import { usePowerSync } from '@powersync/react'
import { useSyncExternalStore } from 'react'

export type Grades = readonly Readonly<MarkdownGrade>[]

/** One watch of the grades per open database, not one per text: a list draws many. It closes with the database. */
const watches = new WeakMap<AbstractPowerSyncDatabase, WatchedQuery<Grades>>()
/** Not `useWatchedQuerySubscription`: it misses a result that lands between a text's render and its effect. */
export function useGrades(): Grades {
  const watch = gradesOf(usePowerSync())
  return useSyncExternalStore(
    (changed) => watch.registerListener({ onStateChange: changed }),
    () => watch.state.data,
  )
}

function gradesOf(database: AbstractPowerSyncDatabase): WatchedQuery<Grades> {
  const open = watches.get(database)
  if (open != null) return open
  const query = { parameters: [], sql: 'select nid as id, "FB", "V" from grades order by nid' }
  const watch = database.query<MarkdownGrade>(query).watch()
  watches.set(database, watch)
  return watch
}
