// fallow-ignore-file unused-file -- the profile's sections use it (#1848, #1849)
import { useStatus } from '@powersync/react'
import { useMemo } from 'react'
import { comparing } from '../../map/rows'
import { rowsState } from '../../sync/read/missing'
import { isOffline } from '../../sync/read/offline'
import { useRead } from '../../sync/read/useRead'
import { useSynced } from '../../sync/read/useSynced'
import { ROUTE_ROWS_SQL, routeRowsOf, type RouteRecord } from './routes'

/** With `arrived`, or a route without a photo would keep its older record and wait for one for good. */
const SAME_ROWS = comparing<RouteRecord>('id', 'arrived', 'block', 'grade', 'name', 'rating', 'topos')

/** Routes by their ids, in that order, live from the device. Pass the ones that show: each brings its photo. */
export function useRouteRows(ids: readonly number[]) {
  const status = useStatus()
  const synced = useSynced('guidebook')
  // The text is the same for a new array of the same ids, so the rows are too.
  const asked = JSON.stringify(ids)
  const { data, retry, ...read } = useRead<RouteRecord>(ROUTE_ROWS_SQL, [asked, synced ? 1 : 0], synced, SAME_ROWS)
  const rows = useMemo(() => routeRowsOf(JSON.parse(asked) as number[], data), [asked, data])
  return { retry, rows, state: rowsState({ offline: isOffline(status), read, shown: rows.length, synced }) }
}
