import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { usePowerSync, useStatus } from '@powersync/react'
import { useEffect, useState } from 'react'
import { isOffline } from '../../sync/read/offline'

/** Reads a form's row by its number or uuid: `null` when the device has none, `undefined` to wait for a better copy. */
export type Read<Row> = (db: AbstractPowerSyncDatabase, key: string, online: boolean) => Promise<null | Row | undefined>

// Read, not watched: a watch is late when its stream has synced. `read` is a module's own function, or each render reads.
/** The row a form is about, which `stream` brings: `undefined` while it may still arrive, `null` once known to be missing. */
export function useFormRow<Row>(read: Read<Row>, key: string, stream: string): null | Row | undefined {
  const db = usePowerSync()
  const status = useStatus()
  const online = !isOffline(status)
  // Kept across restarts, so an old sync may still lack a new row: every later one reads again.
  const syncedAt = status.forStream({ name: stream, parameters: null })?.subscription.lastSyncedAt?.getTime()
  const [row, setRow] = useState<null | Row>()
  useEffect(() => {
    let live = true
    read(db, key, online)
      .then((found) => {
        // Kept once found: a deletion elsewhere takes no form away.
        if (live && (found != null || syncedAt != null)) setRow((held) => held ?? found)
      })
      .catch((cause: unknown) => console.error('[form] row unread', cause))
    return () => {
      live = false
    }
  }, [db, key, online, read, syncedAt])
  return row
}
