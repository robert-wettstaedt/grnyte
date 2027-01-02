import { groupByDay } from '@grnyte/shared/entities/logbook/ascent/days'
import { useStatus } from '@powersync/react'
import { useMemo } from 'react'
import { stateOf } from '../../profile/numbers/numbers'
import { useSignedIn } from '../../sync/collections'
import { derivedState, missing, rowsState } from '../../sync/read/missing'
import { isOffline } from '../../sync/read/offline'
import { useRead } from '../../sync/read/useRead'
import { LOGBOOK_SQL, toLogbook, type LogbookRecord } from './logbook'

/** A sync writes to these tables many times without changing a row: the same ones draw nothing again. */
const SAME_ROWS = { compareBy: (row: object) => JSON.stringify(row), keyBy: ({ id }: { id: string }) => id }

/** The signed-in person's ascents by day, live from the device. */
export function useLogbook() {
  const { account } = useSignedIn()
  const status = useStatus()
  const synced = stateOf(status) === 'known'
  const { data, retry, ...read } = useRead<LogbookRecord>(LOGBOOK_SQL, [account], synced, SAME_ROWS)
  // By hand, as the compiler does not hold it.
  const days = useMemo(() => groupByDay(toLogbook(data)), [data])
  const offline = isOffline(status)
  return {
    days,
    /** The state of a list of so many rows that counts over all ascents. */
    derived: (shown: number) => derivedState({ offline, read, shown, synced }),
    retry,
    state: rowsState({ offline, read, shown: days.length, synced }),
    /** Every ascent is among the days: what counts over all of them may show. */
    whole: missing({ ...read, offline, synced }) === 'gone',
  }
}
