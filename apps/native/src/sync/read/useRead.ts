import type { DifferentialWatchedQueryComparator } from '@powersync/common'
import { useQuery } from '@powersync/react'
import { useState } from 'react'
import { readOf } from './readOf'

/**
 * A watched query that can tell "nothing there" from "not there yet". `arrived`: whether its stream has synced. When that
 * changes the query still holds its older answer, so it is read again, and has not answered until then.
 * `rowComparator`: gives the same `data` again when no row changed.
 */
export function useRead<Row>(
  sql: string,
  parameters: (null | number | string)[],
  arrived: boolean,
  rowComparator?: DifferentialWatchedQueryComparator<Row>,
) {
  const [tries, setTries] = useState(0)
  // The comment makes it another query to PowerSync, which then reads again.
  const result = useQuery<Row>(`${sql} -- ${arrived} ${tries}`, parameters, { rowComparator })
  return { ...readOf(result), data: result.data, retry: () => setTries((last) => last + 1) }
}
