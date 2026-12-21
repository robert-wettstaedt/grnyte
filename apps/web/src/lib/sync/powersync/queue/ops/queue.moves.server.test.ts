import {
  blockCreateQueue,
  blockMergeQueue,
  blockMoveQueue,
  blockReorderQueue,
} from '$lib/entities/guidebook/block/write/queue'
import { placeKey } from '@grnyte/shared/queue/keys'
import { createUploader, enqueue, type QueueEntry } from '@grnyte/shared/queue/queue'
import { db, outcomes, send, sent, state } from '@grnyte/shared/queue/queue.harness'
import { beforeEach, describe, expect, it } from 'vitest'
import { queueable } from '../contract/queueable'

const refused = { json: { message: '{"message":"routes_movedFirst"}' }, ok: false, status: 409 }
const applied = { json: { data: null }, ok: true, status: 200 }

describe('writes on one place', () => {
  const quiet = { apply: async () => {}, reopen: async () => undefined }
  const entries: Record<string, QueueEntry<{ ids: number[]; undoes?: string }>> = {
    'routes.merge': { ...quiet, places: ({ ids }) => ids.map((id) => placeKey('routes', id)) },
    'routes.move': {
      ...quiet,
      places: ({ ids }) => ids.map((id) => placeKey('routes', id)),
      undoes: ({ undoes }) => undoes,
    },
    'routes.update': { ...quiet, subject: ({ ids }) => `routes:${ids[0]}` },
  }
  const queue = (name: keyof typeof entries, ...ids: number[]) => enqueue(db, name, entries[name], { ids }, 'account')
  const undo = (undoes: string, ...ids: number[]) =>
    enqueue(db, 'routes.move', entries['routes.move'], { ids, undoes }, 'account')
  const uploadAll = () => createUploader({ entries, send })(db)

  it('refuses a later write sharing a place with a refused one unsent, and sends the rest', async () => {
    state.answers = [refused, applied]
    const first = await queue('routes.move', 4, 5)
    const merge = await queue('routes.merge', 5, 9)
    const elsewhere = await queue('routes.move', 6)

    await uploadAll()

    expect(sent.map((body) => body.id)).toEqual([first, elsewhere])
    expect((await outcomes(merge))[0]?.status).toBe('refused')
  })

  it('still sends a later plain edit of a row whose move was refused', async () => {
    state.answers = [refused, applied]
    await queue('routes.move', 4)
    const edit = await queue('routes.update', 4)

    await uploadAll()

    expect(sent.at(-1)?.id).toBe(edit)
  })

  it('skips a move undone before it was sent, and sends only the Undo', async () => {
    state.answers = [applied]
    const moved = await queue('routes.move', 4)
    const undone = await undo(moved, 4)

    await uploadAll()

    expect(sent.map((body) => body.id)).toEqual([undone])
  })

  it('sends a move tried without an answer again before its Undo', async () => {
    state.answers = [undefined, applied]
    const moved = await queue('routes.move', 4)
    await expect(uploadAll()).rejects.toThrow()
    const undone = await undo(moved, 4)

    await uploadAll()

    expect(sent.map((body) => body.id)).toEqual([moved, moved, undone])
  })

  it('sends a write queued on the place after the pass that refused one', async () => {
    state.answers = [refused]
    await queue('routes.move', 4)
    await uploadAll()

    state.answers = [applied]
    const again = await queue('routes.move', 4)
    await uploadAll()

    expect(sent.at(-1)?.id).toBe(again)
    expect((await outcomes(again))[0]?.status).toBe('applied')
  })
})

describe('a block move', () => {
  const BLOCK = '0b6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d81'
  const create = blockCreateQueue as QueueEntry<{ areaId: string; name: string; uuid: string }>
  const move = blockMoveQueue as QueueEntry<{ areaId: number; blockIds: string[]; was: Record<string, number> }>
  const moveArgs = { areaId: 5, blockIds: [BLOCK], was: { [BLOCK]: 3 } }

  beforeEach(async () => {
    await db.execute(`insert into users (id, nid, auth_user_fk) values ('2', 2, 'account')`)
    await db.execute(`insert into areas (id, nid, name, region_fk, type) values ('3', 3, 'Nord', 1, 'sector')`)
    await db.execute(`insert into areas (id, nid, name, region_fk, type) values ('5', 5, 'Süd', 1, 'sector')`)
    await db.execute(`insert into blocks (id, nid, area_fk, name, "order", region_fk) values ('7', 7, 5, 'Riff', 0, 1)`)
    await enqueue(db, 'blocks.create', create, { areaId: '3', name: 'Ufo', uuid: BLOCK }, 'account')
  })

  it('shows a block made offline at once last in its new sector, marked, and leaves the old one untyped', async () => {
    await enqueue(db, 'blocks.move', move, moveArgs, 'account')

    expect(await db.getAll('select id, "order", pending from blocks where area_fk = 5 order by "order"')).toEqual([
      { id: '7', order: 0, pending: null },
      { id: BLOCK, order: 1, pending: 1 },
    ])
    expect(await db.get('select type from areas where nid = 3')).toEqual({ type: null })
  })

  it('is refused unsent with the create it names', async () => {
    const moved = await enqueue(db, 'blocks.move', move, moveArgs, 'account')
    state.answers = [{ json: { message: '{"message":"blocks_notFound"}' }, ok: false, status: 404 }]

    await createUploader({ entries: queueable, send })(db)

    expect(sent).toHaveLength(1)
    expect((await outcomes(moved))[0]?.status).toBe('refused')
  })

  it('refuses a reorder of its sector unsent once the move into it was refused', async () => {
    const reorder = blockReorderQueue as QueueEntry<{ areaId: number; orderedIds: number[]; was: string }>
    await db.execute(`update blocks set area_fk = 3 where id = '7'`)
    await enqueue(db, 'blocks.move', move, { areaId: 5, blockIds: [7], was: { 7: 3 } } as never, 'account')
    const reordered = await enqueue(db, 'blocks.reorder', reorder, { areaId: 5, orderedIds: [], was: 'x' }, 'account')
    state.answers = [{ json: { data: null }, ok: true, status: 200 }, refused, applied]

    await createUploader({ entries: queueable, send })(db)

    expect(sent.map((body) => body.name)).toEqual(['blocks.create', 'blocks.move'])
    expect((await outcomes(reordered))[0]?.status).toBe('refused')
  })
})

describe('a block merge', () => {
  const BLOCK = '1c7a3d4e-8f9b-4c0d-9e2f-3a4b5c6d7e82'
  const create = blockCreateQueue as QueueEntry<{ areaId: string; name: string; uuid: string }>
  const merge = blockMergeQueue as QueueEntry<{
    sourceId: string
    survivorId: number
    values: { name?: string }
    was: object
  }>
  const args = { sourceId: BLOCK, survivorId: 7, values: { name: 'Ufo' }, was: {} }

  beforeEach(async () => {
    await db.execute(`insert into users (id, nid, auth_user_fk) values ('2', 2, 'account')`)
    await db.execute(`insert into areas (id, nid, name, region_fk, type) values ('5', 5, 'Süd', 1, 'sector')`)
    await db.execute(`insert into blocks (id, nid, area_fk, name, "order", region_fk) values ('7', 7, 5, 'Riff', 0, 1)`)
    await enqueue(db, 'blocks.create', create, { areaId: '5', name: 'Ufo', uuid: BLOCK }, 'account')
  })

  it('takes a block made offline into the survivor at once: the source leaves, the survivor is marked', async () => {
    await enqueue(db, 'blocks.merge', merge, args, 'account')

    expect(await db.getAll('select id, name, "order", pending from blocks where area_fk = 5')).toEqual([
      { id: '7', name: 'Ufo', order: 0, pending: 1 },
    ])
  })

  it('goes after the create it names, and is refused unsent with it', async () => {
    const merged = await enqueue(db, 'blocks.merge', merge, args, 'account')
    state.answers = [{ json: { message: '{"message":"blocks_notFound"}' }, ok: false, status: 404 }]

    await createUploader({ entries: queueable, send })(db)

    expect(sent.map((body) => body.name)).toEqual(['blocks.create'])
    expect((await outcomes(merged))[0]?.status).toBe('refused')
  })
})
