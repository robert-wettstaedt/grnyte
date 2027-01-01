import { moveNames } from '$lib/entities/device/deviceMoves'
import { blockMergeQueue, blockMoveQueue, blockReorderQueue } from '$lib/entities/guidebook/block/write/queue'
import { blockCreateQueue } from '@grnyte/shared/entities/guidebook/block/queue'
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

describe('a row undone alone, then moved while its old parent stays deleted', () => {
  const SECTOR = '2d8b4e5f-9a0c-4d1e-8f30-4b5c6d7e8f91'
  const BLOCK = '2d8b4e5f-9a0c-4d1e-8f30-4b5c6d7e8f92'
  const ROUTE = '2d8b4e5f-9a0c-4d1e-8f30-4b5c6d7e8f93'
  const run = (name: string, args: object) => enqueue(db, name, queueable[name], args as never, 'account')
  const nid = async (table: string, id: string) =>
    (await db.get<{ nid: number }>(`select nid from ${table} where id = ?`, [id])).nid
  const names = () => sent.map((body) => body.name)
  const uploadAll = () => createUploader({ entries: queueable, send })(db)

  beforeEach(async () => {
    state.answers = [applied]
    await db.execute(`insert into users (id, nid, auth_user_fk) values ('2', 2, 'account')`)
    await db.execute(
      `insert into areas (id, uuid, nid, name, region_fk, type) values ('2d8b4e5f-9a0c-4d1e-8f30-4b5c6d7e8f94', '2d8b4e5f-9a0c-4d1e-8f30-4b5c6d7e8f94', 5, 'Süd', 1, 'sector')`,
    )
    await db.execute(
      `insert into blocks (id, uuid, nid, area_fk, name, "order", region_fk) values ('2d8b4e5f-9a0c-4d1e-8f30-4b5c6d7e8f95', '2d8b4e5f-9a0c-4d1e-8f30-4b5c6d7e8f95', 7, 5, 'Riff', 0, 1)`,
    )
    await run('areas.create', { name: 'Nord', parentFk: '', regionFk: '1', uuid: SECTOR })
    await run('blocks.create', { areaId: SECTOR, name: 'Ufo', uuid: BLOCK })
  })

  /** Moves the block to the south sector, as the move sheet does. */
  const moveBlock = async () => {
    const moved = await moveNames(db, 'blocks', [await nid('blocks', BLOCK)], 5)
    await run('blocks.move', { areaId: moved.to, blockIds: moved.ids, was: moved.was })
    return moved
  }
  const undoBlockAlone = async () => {
    await run('blocks.delete', { id: BLOCK })
    await run('areas.delete', { id: SECTOR })
    await run('blocks.restore', { blockId: BLOCK, mode: 'soft' })
  }

  it('names the block s sector from what its delete kept, and says that it is gone', async () => {
    await undoBlockAlone()

    expect(await moveBlock()).toMatchObject({ gone: true, was: { [BLOCK]: SECTOR } })
    expect(await db.get('select area_fk from blocks where id = ?', [BLOCK])).toEqual({ area_fk: 5 })
  })

  // Deleted first, the server would take the block with its sector and refuse to bring it back.
  it('sends the sector s delete after the block has left it', async () => {
    await undoBlockAlone()
    await moveBlock()
    await uploadAll()

    expect(names()).toEqual(['areas.create', 'blocks.create', 'blocks.restore', 'blocks.move', 'areas.delete'])
  })

  it('cancels the sector s delete with its Undo, as without the move', async () => {
    await undoBlockAlone()
    await moveBlock()
    await run('areas.restore', { areaId: SECTOR, mode: 'soft' })
    await uploadAll()

    expect(names()).toEqual(['areas.create', 'blocks.create', 'blocks.restore', 'blocks.move', 'areas.restore'])
  })

  it('sends a delete tried without an answer again in its place', async () => {
    await uploadAll()
    state.answers = [undefined]
    await undoBlockAlone()
    await expect(uploadAll()).rejects.toThrow()
    await moveBlock()
    state.answers = [applied]
    await uploadAll()

    expect(names().slice(2)).toEqual(['areas.delete', 'areas.delete', 'blocks.restore', 'blocks.move'])
  })

  it('does the same for a route whose block is gone', async () => {
    await run('routes.create', { blockId: BLOCK, name: 'Karma', uuid: ROUTE })
    await run('routes.delete', { id: ROUTE })
    await run('blocks.delete', { id: BLOCK })
    await run('routes.restore', { mode: 'soft', routeId: ROUTE })

    const moved = await moveNames(db, 'routes', [await nid('routes', ROUTE)], 7)
    expect(moved).toMatchObject({ gone: true, was: { [ROUTE]: BLOCK } })
    await run('routes.move', { blockId: moved.to, routeIds: moved.ids, topoLines: '0-x', was: moved.was })
    await uploadAll()

    expect(names().slice(2)).toEqual(['routes.create', 'routes.restore', 'routes.move', 'blocks.delete'])
  })

  // The sector's delete takes the route too, whatever became of the block between them.
  const [ROUTE_GONE, BLOCK_GONE] = [
    ['routes.delete', { id: ROUTE }],
    ['blocks.delete', { id: BLOCK }],
  ] as const
  const SECTOR_GONE = ['areas.delete', { id: SECTOR }] as const
  const ROUTE_BACK = ['routes.restore', { mode: 'soft', routeId: ROUTE }] as const
  const BLOCK_BACK = ['blocks.restore', { blockId: BLOCK, mode: 'soft' }] as const
  it.each([
    ['deleted with it', [ROUTE_GONE, SECTOR_GONE, ROUTE_BACK], ['routes.restore'], ['areas.delete']],
    [
      'deleted before it',
      [ROUTE_GONE, BLOCK_GONE, SECTOR_GONE, ROUTE_BACK],
      ['routes.restore'],
      ['blocks.delete', 'areas.delete'],
    ],
  ] as const)('sends the sector s delete after the route has left its block, %s', async (_, writes, before, after) => {
    await run('routes.create', { blockId: BLOCK, name: 'Karma', uuid: ROUTE })
    await uploadAll()
    for (const [name, args] of writes) await run(name, args)
    const moved = await moveNames(db, 'routes', [await nid('routes', ROUTE)], 7)
    await run('routes.move', { blockId: moved.to, routeIds: moved.ids, topoLines: '0-x', was: moved.was })
    await uploadAll()

    expect(names().slice(3)).toEqual([...before, 'routes.move', ...after])
  })

  const moveRoute = async (to: number, undoes?: string, route = ROUTE) => {
    const moved = await moveNames(db, 'routes', [await nid('routes', route)], to)
    const args = { blockId: moved.to, routeIds: moved.ids, topoLines: '0-x', was: moved.was }
    return run('routes.move', undoes == null ? args : { ...args, undoes })
  }

  // Sent last, the delete would take the block and what is still in it after its Undo was answered as applied.
  it.each(['', ' and back'])(
    'sends it in its place while the block undone alone is still in it: moved out%s',
    async (back) => {
      await run('routes.create', { blockId: BLOCK, name: 'Karma', uuid: ROUTE })
      await uploadAll()
      for (const [name, args] of [BLOCK_GONE, SECTOR_GONE, BLOCK_BACK]) await run(name, args)
      const block = await nid('blocks', BLOCK)
      const moved = await moveRoute(7)
      if (back) await moveRoute(block, moved)
      await uploadAll()

      expect(names().slice(3)).toEqual(['areas.delete', 'blocks.restore', 'routes.move'])
    },
  )

  it('sends it before what was queued after the move, once, also when the app closes on the move', async () => {
    await run('routes.create', { blockId: BLOCK, name: 'Karma', uuid: ROUTE })
    await uploadAll()
    for (const [name, args] of [ROUTE_GONE, BLOCK_GONE, ROUTE_BACK]) await run(name, args)
    await moveRoute(7)
    await run('areas.create', { name: 'Sub', parentFk: SECTOR, regionFk: '1', uuid: crypto.randomUUID() })
    sent.length = 0
    state.answers = [applied, applied, undefined, applied]
    await expect(uploadAll()).rejects.toThrow()
    await uploadAll()

    const ids = new Set(sent.map((body) => body.id))
    expect([...ids].map((id) => sent.find((body) => body.id === id)?.name)).toEqual([
      'routes.restore',
      'routes.move',
      'blocks.delete',
      'areas.create',
    ])
  })

  it('waits for a second row undone and moved out after it was held for the first', async () => {
    const OTHER = '2d8b4e5f-9a0c-4d1e-8f30-4b5c6d7e8f96'
    for (const uuid of [ROUTE, OTHER]) await run('routes.create', { blockId: BLOCK, name: 'Karma', uuid })
    await uploadAll()
    for (const [name, args] of [ROUTE_GONE, ['routes.delete', { id: OTHER }], BLOCK_GONE, ROUTE_BACK] as const)
      await run(name, args)
    await moveRoute(7)
    state.answers = [applied, applied, undefined]
    await expect(uploadAll()).rejects.toThrow()
    await run('routes.restore', { mode: 'soft', routeId: OTHER })
    await moveRoute(7, undefined, OTHER)
    sent.length = 0
    state.answers = [applied]
    await uploadAll()

    expect(names()).toEqual(['routes.move', 'routes.restore', 'routes.move', 'blocks.delete'])
  })
})
