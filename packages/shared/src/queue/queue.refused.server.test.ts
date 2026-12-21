import { createUploader, enqueue, type QueueEntry } from '#queue/queue'
import { db, log, outcomes, queued, send, sent, state, type Answer } from '#queue/queue.harness'
import { beforeEach, expect, it, vi } from 'vitest'

type Row = { parent?: string; uuid: string }
const quiet = { apply: async () => {}, reopen: async () => undefined }
const entries: Record<string, QueueEntry<Row>> = {
  'r.create': {
    ...quiet,
    creates: (args) => args.uuid,
    refersTo: (args) => (args.parent == null ? undefined : [args.parent]),
  },
  'r.delete': { ...quiet, cascades: true, removes: (args) => args.uuid },
  'r.restore': { ...quiet, restores: (args) => args.uuid },
  'r.update': { ...quiet, subject: (args) => `rows:${args.uuid}` },
}
const queue = (name: keyof typeof entries, args: Row) => enqueue(db, name, entries[name], args, 'account')
const ok: Answer = { json: { data: 1 }, ok: true, status: 200 }
const no: Answer = { json: { message: 'nope' }, ok: false, status: 400 }

const refused = vi.fn<NonNullable<Parameters<typeof createUploader>[0]['refused']>>()
const upload = (on = db) => createUploader({ entries, refused, send })(on)
/** What was told, as write id and message. */
const told = () => refused.mock.calls.map(([intent, { message }]) => [intent.id, message ?? null])

beforeEach(() => void refused.mockReset())

it('tells of an edit refused unsent behind a refused one', async () => {
  state.answers = [no]
  const uuid = crypto.randomUUID()
  const [first, second] = [await queue('r.update', { uuid }), await queue('r.update', { uuid })]

  await upload()

  expect(sent).toHaveLength(1)
  expect(told()).toEqual([
    [first, 'nope'],
    [second, null],
  ])
})

it('tells of a write whose create was refused', async () => {
  state.answers = [no]
  const [parent, uuid] = [crypto.randomUUID(), crypto.randomUUID()]
  const [root, child] = [await queue('r.create', { uuid: parent }), await queue('r.create', { parent, uuid })]

  await upload()

  expect(told()).toEqual([
    [root, 'nope'],
    [child, null],
  ])
})

it('tells nothing of a dropped write, and of all that a refused Undo brings back', async () => {
  state.answers = [no]
  const [parent, uuid] = [crypto.randomUUID(), crypto.randomUUID()]
  await queue('r.create', { uuid: parent })
  await queue('r.create', { parent, uuid })
  await queue('r.delete', { uuid: parent })
  await upload()
  expect([sent, told()]).toEqual([[], []])

  const undo = await queue('r.restore', { uuid: parent })
  await upload()

  expect(told()).toEqual([
    [undo, 'nope'],
    // Sent again under its row's uuid, as its first id went with the drop.
    [uuid, null],
  ])
})

it('tells of a write the server failed on three times', async () => {
  state.answers = [{ ok: false, status: 500 }]
  const id = await log('a')
  const uploader = createUploader({ entries, refused, send })
  await expect(uploader(db)).rejects.toThrow()
  await expect(uploader(db)).rejects.toThrow()
  expect(told()).toEqual([])

  await uploader(db)

  expect(told()).toEqual([[id, '{"message":"error_server_title"}']])
})

it('goes on with the next write when the callback throws', async () => {
  state.answers = [no, ok]
  refused.mockImplementation(() => {
    throw new Error('no notification')
  })
  const [first, second] = [await log('a'), await log('b')]

  await upload()

  expect((await outcomes(first, second)).map((outcome) => outcome?.status)).toEqual(['refused', 'applied'])
  expect(await queued()).toBe(0)
})

it('tells of an edit once when the app closes before its upload completes', async () => {
  state.answers = [no]
  const id = await queue('r.update', { uuid: crypto.randomUUID() })
  const closing = new Proxy(db, {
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
  await expect(upload(closing)).rejects.toThrow('closed')

  await upload()

  expect(await queued()).toBe(0)
  expect(told()).toEqual([[id, 'nope']])
})
