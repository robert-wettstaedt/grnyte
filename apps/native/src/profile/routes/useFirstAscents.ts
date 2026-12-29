// fallow-ignore-file unused-file -- the profile's section uses it (#1851)
import { useStatus } from '@powersync/react'
import { comparing } from '../../map/rows'
import { useSignedIn } from '../../sync/collections'
import { rowsState } from '../../sync/read/missing'
import { isOffline } from '../../sync/read/offline'
import { useRead } from '../../sync/read/useRead'
import { useSynced } from '../../sync/read/useSynced'
import { FIRST_ASCENTS_SQL, type FirstAscent } from './firstAscents'

const SAME_ROWS = comparing<FirstAscent>('id', 'year')

/** The signed-in person's first ascents, live from the device. `useRouteRows` gives the ones that show their rows. */
export function useFirstAscents() {
  const { account } = useSignedIn()
  const status = useStatus()
  const synced = useSynced('guidebook')
  const { data: routes, retry, ...read } = useRead<FirstAscent>(FIRST_ASCENTS_SQL, [account], synced, SAME_ROWS)
  return { retry, routes, state: rowsState({ offline: isOffline(status), read, shown: routes.length, synced }) }
}
