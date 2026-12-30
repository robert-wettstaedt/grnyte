import { createUploader, queuedIntents, type Conflict, type Sender } from '@grnyte/shared/queue/queue'
import { nativeQueueable } from '@grnyte/shared/queue/queueable'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, vi } from 'vitest'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import type { Saved, SavingForm } from '../actions/saveQueued'
import { asked, seedPast } from '../conflict/choices'
import { discarded } from './discarded'
import { saveAgain } from './keptRefusal'
import type { Refused } from './withRefused'

export const ACCOUNT = 'account'
export const OPEN: SavingForm = { isOpen: () => true, onStored: () => {} }

/** A device without a connection for each test, so a save does not wait for the server. `fill` gives it its rows. */
export function offlineDevice(fill: (db: PowerSyncDatabase) => Promise<unknown>) {
  const device = {} as { db: PowerSyncDatabase }
  let remove: () => Promise<void>
  beforeEach(async () => {
    const opened = await deviceDatabase()
    device.db = opened.db
    remove = opened.remove
    await fill(opened.db)
    vi.spyOn(opened.db, 'connected', 'get').mockReturnValue(false)
    vi.spyOn(opened.db.currentStatus, 'downloadError', 'get').mockReturnValue(new Error('offline'))
  })
  afterEach(async () => {
    vi.restoreAllMocks()
    discarded.clear()
    await remove()
  })
  return {
    device,
    notices: () => device.db.getAll('select id from write_outcomes'),
    /** Has the server refuse what is queued. */
    refuse: async (conflicts?: Conflict[]) => {
      const send: Sender = async () => ({ json: { conflicts, message: 'Nope.' }, ok: false, status: 400 })
      await createUploader({ entries: nativeQueueable, send })(device.db)
    },
    /** Saves a form that opened with `refused` as `useEditForm` does, after `change`. Answers what is queued then. */
    saveOpened: async <Values extends Record<string, unknown>>(
      { form, refusal }: Refused<Values>,
      replaced: (seed: Values, values: Values) => Partial<Values>,
      save: (edit: { values: Values; was: Partial<Values> }, form: SavingForm) => Promise<Saved>,
      change: Partial<Values> = {},
    ) => {
      const values = { ...form.values, ...change }
      const was = { ...replaced(seedPast(form.choices, form.seed), values), ...asked(form.choices) }
      const edit = { values, was: was as Partial<Values> }
      await saveAgain(device.db, { account: ACCOUNT, refusal }, (saving) => save(edit, saving), OPEN)
      return (await queuedIntents(device.db)).map(({ args }) => JSON.parse(args) as Record<string, unknown>)
    },
  }
}
