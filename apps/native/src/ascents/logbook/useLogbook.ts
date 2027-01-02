import { groupByDay } from '@grnyte/shared/entities/logbook/ascent/days'
import { useStatus } from '@powersync/react'
import { useMemo } from 'react'
import { NOBODY } from '../../account/nobody'
import { stateOf } from '../../profile/numbers/numbers'
import { derivedState, missing, rowsState } from '../../sync/read/missing'
import { isOffline } from '../../sync/read/offline'
import { useRead } from '../../sync/read/useRead'
import { LOGBOOK_SQL, toLogbook, type LogbookRecord } from './logbook'

/** A sync writes to these tables many times without changing a row: the same ones draw nothing again. */
const SAME_ROWS = { compareBy: (row: object) => JSON.stringify(row), keyBy: ({ id }: { id: string }) => id }

/** A climber's ascents by day, live from the device. */
export function useLogbook(account: string) {
  const status = useStatus()
  const synced = stateOf(status) === 'known'
  const { data, retry, ...held } = useRead<LogbookRecord>(LOGBOOK_SQL, [account], synced, SAME_ROWS)
  // Nobody has no ascents, which is not what to say of a climber who is still read.
  const read = account === NOBODY ? { answered: false, failed: false } : held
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
