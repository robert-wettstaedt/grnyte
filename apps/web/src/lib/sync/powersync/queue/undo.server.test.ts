import { createUploader, enqueue, type QueueEntry } from '@grnyte/shared/queue/queue'
import { db, send, sent, state } from '@grnyte/shared/queue/queue.harness'
import { beforeEach, describe, expect, it } from 'vitest'
import { pinAnswer, releaseAnswer, undoSnapshot } from './undo'

const ROW = '0d8f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d70'
const entry: QueueEntry<{ id: string }> = {
  apply: async () => {},
  removes: (args) => args.id,
  reopen: async () => undefined,
}
const restore: QueueEntry<{ blockId: string }> = {
  apply: async () => {},
  reopen: async () => undefined,
  restores: (args) => args.blockId,
}
const entries = { 'b.delete': entry, 'b.restore': restore } as Record<string, QueueEntry<never>>
const soft = { blockId: ROW, mode: 'soft' }
const hard = { block: { name: 'Ufo' }, blockId: 5, mode: 'hard', uuid: ROW }
const remove = () => enqueue(db, 'b.delete', entry, { id: ROW }, 'account')
const upload = () => createUploader({ entries, send })(db)
const lost = undefined
const applied = { json: { data: hard }, ok: true, status: 200 } as const

describe('the Undo of a queued delete', () => {
  beforeEach(() => {
    state.answers = [applied]
  })

  it('restores softly by uuid while the delete was never sent, and the pair cancels', async () => {
    const id = await remove()
    expect(await undoSnapshot(db, id, soft)).toEqual(soft)

    await enqueue(db, 'b.restore', restore, { blockId: ROW }, 'account')
    await upload()
    expect(sent.map((body) => body.name)).toEqual(['b.restore'])
  })

  it('restores from the answer once the delete was answered', async () => {
    const id = await remove()
    await upload()

    expect(await undoSnapshot(db, id, soft)).toEqual(hard)
  })

  it('sends a tried delete again despite a later restore, and waits for its answer', async () => {
    const id = await remove()
    state.answers = [lost as never, applied]
    await expect(upload()).rejects.toThrow()

    await enqueue(db, 'b.restore', restore, { blockId: ROW }, 'account')
    const waiting = undoSnapshot(db, id, soft)
    await upload()

    expect(await waiting).toEqual(hard)
    expect(sent.map((body) => body.name)).toEqual(['b.delete', 'b.delete', 'b.restore'])
  })

  it('restores from the answer when the upload finishes right after its first read', async () => {
    const id = await remove()
    state.answers = [lost as never, applied]
    await expect(upload()).rejects.toThrow()

    let reads = 0
    const racing = new Proxy(db, {
      get(target, key) {
        const value: unknown = Reflect.get(target, key, target)
        if (typeof value !== 'function') return value
        if (key !== 'get' && key !== 'getOptional') return value.bind(target)
        return async (...args: unknown[]) => {
          const row: unknown = await value.apply(target, args)
          if (reads++ === 0) await upload()
          return row
        }
      },
    })

    expect(await undoSnapshot(racing, id, soft)).toEqual(hard)
  })

  it('keeps a pinned answer past the minute every other answer is kept', async () => {
    const id = await remove()
    await pinAnswer(db, id)
    await upload()
    await db.execute(`update write_outcomes set created_at = '2000-01-01T00:00:00.000Z'`)
    // Another answer prunes the old ones.
    await enqueue(db, 'b.delete', entry, { id: crypto.randomUUID() }, 'account')
    await upload()
    expect(await undoSnapshot(db, id, soft)).toEqual(hard)

    await releaseAnswer(db, id)
    await db.execute(`update write_outcomes set created_at = '2000-01-01T00:00:00.000Z'`)
    await enqueue(db, 'b.delete', entry, { id: crypto.randomUUID() }, 'account')
    await upload()
    expect(await db.getOptional('select 1 from write_outcomes where id = ?', [id])).toBeNull()
  })
})

describe('the Undo of a queued move', () => {
  const move: QueueEntry<{ ids: string[] }> = {
    apply: async () => {},
    places: (args) => args.ids.map((id) => `routes:${id}:place`),
    reopen: async () => undefined,
  }
  const before = { previous: [{ blockId: ROW, id: ROW }] }
  const answered = { previous: [{ blockId: 3, id: 7 }] }
  const queue = () => enqueue(db, 'r.move', move, { ids: [ROW] }, 'account')
  const uploadMoves = () => createUploader({ entries: { 'r.move': move } as never, send })(db)

  it('moves back as the device showed it while the move was never sent', async () => {
    expect(await undoSnapshot(db, await queue(), before)).toEqual(before)
  })

  it('waits for the answer of a move tried without one, and moves back as the server answered', async () => {
    state.answers = [lost as never, { json: { data: answered }, ok: true, status: 200 }]
    const id = await queue()
    await expect(uploadMoves()).rejects.toThrow()

    const waiting = undoSnapshot(db, id, before)
    await uploadMoves()

    expect(await waiting).toEqual(answered)
  })
})
