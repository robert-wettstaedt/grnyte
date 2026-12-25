import { usePowerSync, useStatus } from '@powersync/react'
import { useEffect, useState } from 'react'
import { readAscentRoute, type AscentRoute } from './ascentRoute'

/**
 * The route to log on: `undefined` while it may still arrive, `null` once it is known to be missing. Kept once found, so
 * that a deletion elsewhere does not take a form away. Read, not watched: a watch is late when its stream has synced.
 */
export function useAscentRoute(key: string): AscentRoute | null | undefined {
  const db = usePowerSync()
  const stream = useStatus().forStream({ name: 'guidebook', parameters: null })
  // Kept across restarts, so an old sync may still lack a new route: every later one reads again.
  const syncedAt = stream?.subscription.lastSyncedAt?.getTime()
  const [route, setRoute] = useState<AscentRoute | null>()
  useEffect(() => {
    let live = true
    readAscentRoute(db, key)
      .then((found) => {
        if (live && (found != null || syncedAt != null)) setRoute((held) => held ?? found)
      })
      .catch((cause: unknown) => console.error('[ascent] route unread', cause))
    return () => {
      live = false
    }
  }, [db, key, syncedAt])
  return route
}
