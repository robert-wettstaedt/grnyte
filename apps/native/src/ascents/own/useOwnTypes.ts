import { usePowerSync } from '@powersync/react'
import { useSyncExternalStore } from 'react'
import { watchOnce } from '../../markdown/names/watchOnce'
import { useSignedIn } from '../../sync/collections'
import { OWN_ASCENTS_SQL, ownTypesOf, type OwnAscent } from './ownTypes'

/** How the signed-in person did on each route, live from the device: what a list of routes shows as `type`. */
export function useOwnTypes() {
  const { account } = useSignedIn()
  const watch = watchOnce<OwnAscent>(usePowerSync(), OWN_ASCENTS_SQL, [account])
  const ascents = useSyncExternalStore(
    (changed) => watch.registerListener({ onStateChange: changed }),
    () => watch.state.data,
  )
  return ownTypesOf(ascents)
}
