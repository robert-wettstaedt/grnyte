import type { MarkdownGrade } from '@grnyte/shared/markdown/remark-grades'
import { usePowerSync } from '@powersync/react'
import { useSyncExternalStore } from 'react'
import { watchOnce } from './watchOnce'

export type Grades = readonly Readonly<MarkdownGrade>[]

/** Not `useWatchedQuerySubscription`: it misses a result that lands between a text's render and its effect. */
export function useGrades(): Grades {
  const watch = watchOnce<MarkdownGrade>(usePowerSync(), 'select nid as id, "FB", "V" from grades order by nid')
  return useSyncExternalStore(
    (changed) => watch.registerListener({ onStateChange: changed }),
    () => watch.state.data,
  )
}
