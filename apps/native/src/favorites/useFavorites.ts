import { useStatus } from '@powersync/react'
import { useMemo } from 'react'
import { comparing } from '../map/rows'
import { useSignedIn } from '../sync/collections'
import { rowsState } from '../sync/read/missing'
import { isOffline } from '../sync/read/offline'
import { useRead } from '../sync/read/useRead'
import { useSynced } from '../sync/read/useSynced'
import { FAVORITES_SQL, favoritesOf, type FavoriteRecord } from './favorites'

/** The favorites, their areas and blocks, their routes and photos. */
const STREAMS = ['region_activity', 'map', 'guidebook']

/** With `arrived`, or a block without a photo would keep its older record and wait for one for good. */
const SAME_ROWS = comparing<FavoriteRecord>('id', 'arrived', 'entityId', 'entityType', 'object')

/** The signed-in person's favorites, live from the device. `useRouteRows` gives the routes their rows. */
export function useFavorites() {
  const { account } = useSignedIn()
  const status = useStatus()
  const guidebook = useSynced('guidebook')
  const synced = STREAMS.every((name) => status.forStream({ name, parameters: null })?.subscription.hasSynced === true)
  const parameters = [account, guidebook ? 1 : 0]
  const { data, retry, ...read } = useRead<FavoriteRecord>(FAVORITES_SQL, parameters, synced, SAME_ROWS)
  // By hand, as the compiler does not hold it.
  const { all, areas, blocks, routes } = useMemo(() => favoritesOf(data), [data])
  const shown = areas.length + blocks.length + routes.length
  const list = { offline: isOffline(status), read, synced }
  return {
    /** For "Remove all". `undefined` until it is known: an object that may still come cannot be removed yet. */
    all: synced && read.answered ? all : undefined,
    areas,
    blocks,
    retry,
    routes,
    /** Of the routes alone: blocks that are there say nothing about them. */
    routesState: rowsState({ ...list, shown: routes.length }),
    state: rowsState({ ...list, shown }),
  }
}
