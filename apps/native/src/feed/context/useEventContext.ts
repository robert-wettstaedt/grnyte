import { useQuery, useStatus } from '@powersync/react'
import { useMemo } from 'react'
import { comparing } from '../../map/rows'
import { useSignedIn } from '../../sync/collections'
import { answerOf } from '../../sync/read/answer'
import type { EventContext } from '../data/event'

interface Region {
  name: string
  nid: number
}
const REGIONS = comparing<Region>('nid', 'name')

/** What a card and a notification need beside their own row: the regions' names, and whether every member arrived. */
export function useEventContext(): EventContext {
  const status = useStatus()
  const { openedAt } = useSignedIn()
  const regions = useQuery<Region>('select nid, name from regions', [], { rowComparator: REGIONS }).data
  const membersSynced = answerOf(status, ['members'], openedAt) === 'answered'
  // By hand, as the compiler does not hold it: a new one would map every card and row again.
  return useMemo(
    () => ({ membersSynced, regions: new Map(regions.map(({ name, nid }) => [nid, name])) }),
    [membersSynced, regions],
  )
}
