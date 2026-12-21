import { createUploader, enqueue, type QueueEntry } from '#queue/queue'
import { db, log, send, sent, state } from '#queue/queue.harness'
import { describe, expect, it } from 'vitest'

describe('an edit of a row made on the device', () => {
  type Row = { name?: string; uuid: string }
  const quiet = { apply: async () => {}, reopen: async () => undefined }
  const entries: Record<string, QueueEntry<Row>> = {
    'r.create': { ...quiet, creates: (args) => args.uuid },
    'r.delete': { ...quiet, removes: (args) => args.uuid },
    'r.update': { ...quiet, refersTo: (args) => [args.uuid], subject: (args) => `rows:${args.uuid}` },
  }
  const queue = (name: keyof typeof entries, args: Row) => enqueue(db, name, entries[name], args, 'account')
  const uploadAll = () => createUploader({ entries, send })(db)
  const refusal = { json: { message: 'nope' }, ok: false, status: 400 } as const
  const ok = { json: { data: 1 }, ok: true, status: 200 } as const

  it('is refused unsent with the create it edits', async () => {
    state.answers = [refusal, ok]
    const uuid = crypto.randomUUID()
    const create = await queue('r.create', { name: 'a', uuid })
    const edit = await queue('r.update', { name: 'b', uuid })
    const after = await log('after')

    await uploadAll()

    expect(sent.map((body) => body.id)).toEqual([create, after])
    expect(await db.get('select status, cause from write_outcomes where id = ?', [edit])).toEqual({
      cause: create,
      status: 'refused',
    })
  })

  it('is never sent when the create it edits was dropped', async () => {
    const uuid = crypto.randomUUID()
    await queue('r.create', { name: 'a', uuid })
    await queue('r.update', { name: 'b', uuid })
    await queue('r.delete', { uuid })
    const after = await log('after')

    await uploadAll()

    expect(sent.map((body) => body.id)).toEqual([after])
  })
})
