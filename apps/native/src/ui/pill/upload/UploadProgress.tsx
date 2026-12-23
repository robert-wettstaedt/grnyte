import { queuedChanges } from '@grnyte/shared/queue/queue'
import { READ_STATE } from '@grnyte/shared/queue/queueable'
import { usePowerSync } from '@powersync/react'
import { createContext, useEffect, useState, type ReactNode } from 'react'
import { nextUpload } from './nextUpload'

const COUNT_THROTTLE_MS = 300

/** The upload running now; a `total` of 0 is none. */
export const UploadContext = createContext({ done: 0, total: 0 })

/** Counts the changes on their way up for every screen's pill, once, so that a change of screen keeps the count. */
export function UploadProgress({ children }: { children: ReactNode }) {
  const db = usePowerSync()
  const [upload, setUpload] = useState({ done: 0, total: 0 })

  useEffect(() => {
    let live = true
    const count = async () => {
      try {
        const left = await queuedChanges(db, READ_STATE)
        if (!live) return
        // The held one when nothing changed, or every screen's pill would render for a write it does not count.
        setUpload((held) => {
          const next = nextUpload(held.total, left)
          return next.done === held.done && next.total === held.total ? held : next
        })
      } catch (cause) {
        // A count still running when the account's database closes fails, and nobody reads it.
        if (live) console.error('[pill] queue uncounted', cause)
      }
    }
    void count()
    // The upload table itself: a queued and a sent write each change it, whatever rows they touch.
    const stop = db.onChange({ onChange: count }, { tables: ['ps_crud'], throttleMs: COUNT_THROTTLE_MS })
    return () => {
      live = false
      stop()
    }
  }, [db])

  return <UploadContext value={upload}>{children}</UploadContext>
}
