// Remove after 2027-05-16, when no device can still hold a Zero copy (issue 1152).
import { storage } from '../../device/storage'

/** Zero's registry of its IndexedDB databases: object store `chunks`, key `dbs`, a record keyed by database name. */
const REGISTRY = 'replicache-dbs-v0'
const MARKER = 'zeroStorageDropped'

export type ZeroStorageResult = 'blocked' | 'done' | 'failed'

/** Deletes every database Zero registered, then the registry; the marker is set only once all are gone. A sign-out
 *  passes `always`: a rollback to a Zero build can write a copy after the marker. */
export async function dropZeroStorage(opts?: { always?: boolean }): Promise<ZeroStorageResult> {
  if (typeof indexedDB === 'undefined' || (!opts?.always && storage.get(MARKER) != null)) return 'done'
  try {
    for (const name of [...(await registeredNames()), REGISTRY]) {
      // A blocked delete stays pending until the other tab lets go, so this settles now and retries next start.
      if ((await remove(name)) === 'blocked') return 'blocked'
    }
    storage.set(MARKER, '1')
    return 'done'
  } catch (error) {
    console.error('[zeroStorage] Zero data left on this device', error)
    return 'failed'
  }
}

function registeredNames(): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(REGISTRY)
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      if (!db.objectStoreNames.contains('chunks')) {
        db.close()
        return resolve([])
      }
      const get = db.transaction('chunks', 'readonly').objectStore('chunks').get('dbs')
      get.onerror = () => reject(get.error)
      get.onsuccess = () => {
        db.close()
        resolve(Object.keys((get.result as Record<string, unknown> | undefined) ?? {}))
      }
    }
  })
}

function remove(name: string): Promise<'blocked' | 'deleted'> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(name)
    request.onsuccess = () => resolve('deleted')
    request.onerror = () => reject(request.error)
    request.onblocked = () => resolve('blocked')
  })
}
