import { PowerSyncDatabase } from '@powersync/node'
import { deviceSchema } from '#powersync/localTables'
import { createUploader, enqueue, type Outcome, type QueueEntry, type Sender } from '#queue/queue'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach } from 'vitest'

// The queue on a real PowerSync file: `ps_crud`, insert-only and local-only tables behave as the device's do.
let dir: string
// Live bindings: reassigned by `open` and the hooks, read by the test files.
export let db: PowerSyncDatabase

/** An entry that writes an optimistic ascent under the uuid its args carry. */
export const ascentEntry: QueueEntry<{ notes: string; uuid: string }> = {
  apply: async (tx, { notes, uuid }) => {
    await tx.execute('insert into ascents (id, notes, pending) values (?, ?, 1)', [uuid, notes])
  },
  reopen: async () => undefined,
}

const open = async () => {
  db = new PowerSyncDatabase({
    database: { dbFilename: 'queue.sqlite', dbLocation: dir, implementation: { type: 'node:sqlite' } },
    schema: deviceSchema,
  })
  await db.waitForReady()
}
/** The same file opened again, as after a reload. */
export const reopen = async () => {
  await db.close()
  await open()
}

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'grnyte-queue-'))
  await open()
})

afterEach(async () => {
  await db.close()
  rmSync(dir, { force: true, recursive: true })
})

/** `on` as an app that closes after each upload step: what the step stored stays, its intent stays queued. */
export const closing = (on: PowerSyncDatabase) =>
  new Proxy(on, {
    get(target, key) {
      if (key === 'getNextCrudTransaction') {
        return async () => ({
          ...(await target.getNextCrudTransaction()),
          complete: () => Promise.reject(new Error('closed')),
        })
      }
      const value: unknown = Reflect.get(target, key, target)
      return typeof value === 'function' ? value.bind(target) : value
    },
  })

export type Answer = Awaited<ReturnType<Sender>>
export let sent: { args: unknown; id: string; name: string }[] = []
/** What the server answers each send, in order; the last one repeats. */
export const state: { answers: Answer[] } = { answers: [] }
export const send: Sender = async (body) => {
  sent.push(JSON.parse(body))
  return state.answers.length > 1 ? state.answers.shift() : state.answers[0]
}
/** Queues an ascent with the test entry, under a fresh device id. */
export const log = (notes: string) =>
  enqueue(db, 'ascents.create', ascentEntry, { notes, uuid: crypto.randomUUID() }, 'account')
export const upload = () => createUploader({ entries: {}, send })(db)
export const outcomes = (...ids: string[]) =>
  Promise.all(
    ids.map((id) =>
      db.getOptional<Outcome & { id: string }>(
        'select id, status, data, message, field from write_outcomes where id = ?',
        [id],
      ),
    ),
  )
export const queued = async () => (await db.getAll('select 1 from ps_crud')).length

beforeEach(() => {
  sent = []
  state.answers = [{ json: { data: { id: 7 } }, ok: true, status: 200 }]
})
