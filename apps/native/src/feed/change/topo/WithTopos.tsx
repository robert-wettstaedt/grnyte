import type { ChangeTopo } from '@grnyte/shared/entities/feed/event/change/change'
import { useQuery } from '@powersync/react'
import type { ReactNode } from 'react'
import { TOPOS_SQL, toposById, type ToposRow } from './topos'

interface Props {
  children: (topos: ReadonlyMap<number, ChangeTopo>) => ReactNode
  ids: readonly number[]
}

const SAME = { rowComparator: { compareBy: ({ topos }: ToposRow) => topos, keyBy: ({ topos }: ToposRow) => topos } }

/** Reads the topos that changes were made on. Where there are any, nothing shows before the first answer, or the rows
 *  would move for the photos. */
export function WithTopos({ children, ids }: Props) {
  const { data, isLoading } = useQuery<ToposRow>(TOPOS_SQL, [JSON.stringify(ids)], SAME)
  return isLoading && ids.length > 0 ? null : children(toposById(data))
}
