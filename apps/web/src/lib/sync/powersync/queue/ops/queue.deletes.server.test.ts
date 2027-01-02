import { undoSnapshot } from '@grnyte/shared/entities/device/undo'
import { areaDeleteQueue, areaRestoreQueue } from '@grnyte/shared/entities/guidebook/area/queue'
import { blockDeleteQueue, blockRestoreQueue } from '@grnyte/shared/entities/guidebook/block/queue'
import { routeDeleteQueue, routeRestoreQueue } from '@grnyte/shared/entities/guidebook/route/queue'
import { ascentDeleteQueue, ascentQueue } from '@grnyte/shared/entities/logbook/ascent/queue'
import { createUploader, enqueue, type QueueEntry } from '@grnyte/shared/queue/queue'
import { db, send, sent, state } from '@grnyte/shared/queue/queue.harness'
import { sharedQueueable as queueable } from '@grnyte/shared/queue/queueable'
import { beforeEach, describe, expect, it } from 'vitest'

const AREA = '0c7f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d70'
const SECTOR = '0c7f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d71'
const BLOCK = '0c7f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d72'
const ROUTE = '0c7f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d73'

type Row = { id: number | string }
const run = (name: string, entry: unknown, args: object) =>
  enqueue(db, name, entry as QueueEntry<never>, args as never, 'account')
const ids = async () =>
  (
    await db.getAll<{ id: string }>(
      `select id from areas union all select id from blocks union all select id from routes order by id`,
    )
  ).map((row) => row.id)

describe('a delete on the device', () => {
  beforeEach(async () => {
    await db.execute(`insert into areas (id, nid, name, region_fk, type) values (?, 2, 'Frankenjura', 1, 'area')`, [
      AREA,
    ])
    await db.execute(
      `insert into areas (id, nid, parent_fk, name, region_fk, type) values (?, 3, 2, 'Wolfsschlucht', 1, 'sector')`,
      [SECTOR],
    )
    await db.execute(`insert into blocks (id, nid, area_fk, name, "order", region_fk) values (?, 5, 3, 'Ufo', 0, 1)`, [
      BLOCK,
    ])
    await db.execute(`insert into routes (id, nid, block_fk, name, region_fk) values (?, 7, 5, 'Karma', 1)`, [ROUTE])
  })

  it('takes a sector away with its blocks and routes, and leaves its parent without a type', async () => {
    await run('areas.delete', areaDeleteQueue, { id: SECTOR })

    expect(await ids()).toEqual([AREA])
    expect(await db.get('select type from areas where nid = 2')).toEqual({ type: null })
  })

  it('takes a block away with its routes, and a route alone', async () => {
    await run('blocks.delete', blockDeleteQueue, { id: BLOCK })
    expect(await ids()).toEqual([AREA, SECTOR])

    await run('blocks.restore', blockRestoreQueue, { blockId: BLOCK, mode: 'soft' })
    await run('routes.delete', routeDeleteQueue, { id: ROUTE })
    expect(await ids()).toEqual([AREA, SECTOR, BLOCK])
  })

  it('brings all of it back on Undo, as it was', async () => {
    await run('areas.delete', areaDeleteQueue, { id: SECTOR })
    await run('areas.restore', areaRestoreQueue, { areaId: SECTOR, mode: 'soft' })

    expect(await ids()).toEqual([AREA, SECTOR, BLOCK, ROUTE].sort())
    expect(await db.get('select name, nid, parent_fk, type from areas where id = ?', [SECTOR])).toEqual({
      name: 'Wolfsschlucht',
      nid: 3,
      parent_fk: 2,
      type: 'sector',
    })
    expect(await db.get('select type from areas where nid = 2')).toEqual({ type: 'area' })
  })

  it('brings a route back from a hard restore too', async () => {
    await run('routes.delete', routeDeleteQueue, { id: ROUTE })
    await run('routes.restore', routeRestoreQueue, { mode: 'hard', routeId: 7, uuid: ROUTE } as never)

    expect(await ids()).toContain(ROUTE)
  })

  it('names the row it deletes and brings back by device id, also an uploaded one', () => {
    const names = (entry: unknown, args: Record<string, unknown> & Row) => {
      const hooks = entry as QueueEntry<typeof args>
      return [hooks.removes?.(args), hooks.restores?.(args)]
    }
    expect(names(areaDeleteQueue, { id: SECTOR })).toEqual([SECTOR, undefined])
    expect(names(blockRestoreQueue, { blockId: BLOCK, id: 0, mode: 'soft' })).toEqual([undefined, BLOCK])
    expect(names(routeRestoreQueue, { id: 0, mode: 'hard', routeId: 7, uuid: ROUTE })).toEqual([undefined, ROUTE])
  })
})

describe('an ascent deleted on the device', () => {
  const ASCENT = '0c7f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'
  const entries = { 'ascents.create': ascentQueue, 'ascents.delete': ascentDeleteQueue } as Record<
    string,
    QueueEntry<never>
  >
  const upload = () => createUploader({ entries, send })(db)
  const ascents = async () => (await db.getAll<{ id: string }>('select id from ascents')).map((row) => row.id)

  beforeEach(async () => {
    await db.execute(`insert into users (id, nid, auth_user_fk) values ('u', 4, 'account')`)
    await db.execute(`insert into routes (id, nid, block_fk, name, region_fk) values (?, 7, 5, 'Karma', 1)`, [ROUTE])
    state.answers = []
  })

  it('sends nothing for one logged and deleted before it uploaded', async () => {
    await run('ascents.create', ascentQueue, { dateTime: '2026-10-01', routeId: ROUTE, type: 'flash', uuid: ASCENT })
    await run('ascents.delete', ascentDeleteQueue, { id: ASCENT })
    expect(await ascents()).toEqual([])

    await upload()

    expect(sent).toEqual([])
  })

  it('takes an uploaded one away at once and sends its delete', async () => {
    await db.execute(
      `insert into ascents (id, uuid, nid, created_by, region_fk, route_fk, type) values (?, ?, 9, 4, 1, 7, 'flash')`,
      [ASCENT, ASCENT],
    )
    await run('ascents.delete', ascentDeleteQueue, { id: ASCENT })
    expect(await ascents()).toEqual([])

    state.answers = [{ json: {}, ok: true, status: 200 }]
    await upload()

    expect(sent.map((body) => body.name)).toEqual(['ascents.delete'])
  })
})

describe('a subtree made and deleted on the device', () => {
  const NEW = '0c7f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d80'
  const UFO = '0c7f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d81'
  const KARMA = '0c7f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d82'
  const ok = { json: { data: { id: 1 } }, ok: true, status: 200 } as const
  const build = [
    ['areas.create', { name: 'Neu', parentFk: '2', regionFk: '1', uuid: NEW }],
    ['blocks.create', { areaId: NEW, name: 'Ufo', uuid: UFO }],
    ['routes.create', { blockId: UFO, name: 'Karma', uuid: KARMA }],
  ] as const
  const upload = () => createUploader({ entries: queueable, send })(db)
  const names = () => sent.map((body) => body.name)
  /** Deleted, the drop decided by an upload, then undone. */
  const undoAfterDrop = async () => {
    await run('areas.delete', queueable['areas.delete'], { id: NEW })
    await upload()
    await run('areas.restore', queueable['areas.restore'], { areaId: NEW, mode: 'soft' })
  }

  beforeEach(async () => {
    await db.execute(`insert into users (id, nid, auth_user_fk) values ('u', 4, 'account')`)
    await db.execute(`insert into areas (id, nid, name, region_fk, type) values (?, 2, 'Frankenjura', 1, 'area')`, [
      AREA,
    ])
    for (const [name, args] of build) await run(name, queueable[name], args)
    state.answers = [ok]
  })

  it('sends none of it, also after a reload', async () => {
    await run('areas.delete', queueable['areas.delete'], { id: NEW })
    await upload()
    expect(sent).toEqual([])

    await upload()
    expect(sent).toEqual([])
    expect(await db.getAll<{ id: string }>(`select id from queued_rows where state = 'dropped' order by id`)).toEqual(
      [{ id: NEW }, { id: UFO }, { id: KARMA }].sort((a, b) => a.id.localeCompare(b.id)),
    )
  })

  it('brings all of it back on an Undo after the decision, each sent once, parent first', async () => {
    await undoAfterDrop()
    await upload()

    expect(names()).toEqual(['areas.create', 'blocks.create', 'routes.create'])
    expect(await ids()).toEqual(expect.arrayContaining([NEW, UFO, KARMA]))
  })

  it('refuses all of it, the rest unsent, when the Undo is refused', async () => {
    await undoAfterDrop()
    state.answers = [{ json: { message: 'nope' }, ok: false, status: 400 }]
    await upload()

    expect(names()).toEqual(['areas.create'])
    expect(await db.getAll("select name from write_outcomes where status = 'refused' order by name")).toEqual([
      { name: 'areas.create' },
      { name: 'blocks.create' },
      { name: 'routes.create' },
    ])
  })

  it('refuses what was made under a row refused on the way back, unsent', async () => {
    await undoAfterDrop()
    state.answers = [ok, { json: { message: 'nope' }, ok: false, status: 400 }]
    await upload()

    expect(names()).toEqual(['areas.create', 'blocks.create'])
    expect(await db.getAll("select name from write_outcomes where status = 'refused' order by name")).toEqual([
      { name: 'blocks.create' },
      { name: 'routes.create' },
    ])
  })

  it('sends all of it, delete last, once a create in it was tried', async () => {
    state.answers = [ok, undefined as never]
    await expect(upload()).rejects.toThrow()
    await run('areas.delete', queueable['areas.delete'], { id: NEW })
    state.answers = [ok]
    await upload()

    expect(names()).toEqual(['areas.create', 'blocks.create', 'blocks.create', 'routes.create', 'areas.delete'])
  })
})

describe('writes queued on a row made and deleted on the device', () => {
  const [NEW, UFO, KARMA, OTHER, THIRD] = [0, 1, 2, 3, 4].map((n) => `0c7f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d9${n}`)
  type Write = [name: keyof typeof queueable, args: object]
  const queue = async (...writes: Write[]) => {
    const ids = []
    for (const [name, args] of writes) ids.push(await run(name, queueable[name], args))
    return ids
  }
  const upload = () => createUploader({ entries: queueable, send })(db)
  const names = () => sent.map((body) => body.name)
  const line = { path: 'M0.2,0.9 L0.5,0.1', topType: 'top' }
  const sector: Write = ['areas.create', { name: 'Neu', parentFk: '2', regionFk: '1', uuid: NEW }]
  const block = (uuid: string, areaId: number | string): Write => [
    'blocks.create',
    { areaId: String(areaId), name: 'Ufo', uuid },
  ]
  const route = (uuid: string): Write => ['routes.create', { blockId: '5', name: 'Karma', uuid }]
  const moveBlocks = (was: Record<string, number | string>): Write => [
    'blocks.move',
    { areaId: 4, blockIds: Object.keys(was).map((id) => (id === '5' ? 5 : id)), was },
  ]
  const deleted = (table: 'areas' | 'blocks' | 'routes', id: string): Write => [`${table}.delete`, { id }]

  // Uploaded: sectors 3 and 4, blocks 5 and 6 in the first, route 7 and photo 9 on block 5.
  beforeEach(async () => {
    await db.execute(`insert into users (id, nid, auth_user_fk) values ('u', 4, 'account')`)
    await db.execute(
      `insert into areas (id, nid, parent_fk, name, region_fk, type)
       values ('a2', 2, null, 'Frankenjura', 1, 'area'), ('a3', 3, 2, 'Wolfsschlucht', 1, 'sector'), ('a4', 4, 2, 'Eldorado', 1, 'sector')`,
    )
    await db.execute(
      `insert into blocks (id, nid, area_fk, name, "order", region_fk) values ('b5', 5, 3, 'Alt', 0, 1), ('b6', 6, 3, 'Neben', 1, 1)`,
    )
    await db.execute(`insert into routes (id, nid, block_fk, name, region_fk) values ('r7', 7, 5, 'Alt', 1)`)
    await db.execute(`insert into topos (id, nid, block_fk, region_fk) values ('9', 9, 5, 1)`)
    state.answers = [{ json: { data: { id: 1 } }, ok: true, status: 200 }]
  })

  const merge: Write = ['routes.merge', { sourceId: KARMA, survivorId: OTHER, topoLines: '', values: {}, was: {} }]
  it.each<[string, Write[]]>([
    ['a move with an uploaded block', [block(UFO, 3), moveBlocks({ 5: 3, [UFO]: 3 }), deleted('blocks', UFO)]],
    [
      'a move out of a sector deleted later',
      [sector, block(UFO, NEW), moveBlocks({ [UFO]: NEW }), deleted('areas', NEW)],
    ],
    [
      'a reorder with an uploaded block',
      [block(UFO, 3), ['blocks.reorder', { areaId: 3, orderedIds: [UFO, 5, 6], was: '' }], deleted('blocks', UFO)],
    ],
    [
      'lines saved with those of an uploaded route',
      [
        route(KARMA),
        ['topos.saveLines', { changes: [KARMA, 7].map((routeFk) => ({ line, routeFk, was: null })), topoId: 9 }],
        deleted('routes', KARMA),
      ],
    ],
    ['a merge of two new routes', [route(KARMA), route(OTHER), merge, deleted('routes', OTHER)]],
  ])('are all sent, the delete last: %s', async (_title, writes) => {
    await queue(...writes)

    await upload()

    expect(names()).toEqual(writes.map(([name]) => name))
  })

  it('are all sent when a block shares a move after its sector was undone', async () => {
    await queue(sector, block(UFO, NEW), deleted('areas', NEW))
    await upload()
    await queue(['areas.restore', { areaId: NEW, mode: 'soft' }])
    await queue(moveBlocks({ 5: 3, [UFO]: NEW }), deleted('areas', NEW))

    await upload()

    expect(names()).toEqual(['areas.create', 'blocks.create', 'blocks.move', 'areas.delete'])
  })

  it('stay unsent while they changed only that row, and all go out on its Undo', async () => {
    const ids = await queue(
      route(KARMA),
      ['routes.update', { blockId: '5', id: KARMA, name: 'Karma neu', was: { name: 'Karma' } }],
      ['routes.move', { blockId: 6, routeIds: [KARMA], topoLines: '', was: { [KARMA]: 5 } }],
      ['favorites.set', { entityId: KARMA, entityType: 'route', saved: true, userId: 4 }],
      ['topos.saveLines', { changes: [{ line, routeFk: KARMA, was: null }], topoId: 9 }],
      deleted('routes', KARMA),
    )
    await upload()
    expect(names()).toEqual([])
    // Its Undo toast moves it back as shown, without waiting for an answer.
    expect(await undoSnapshot(db, ids[2], 'as shown')).toBe('as shown')

    const [undo] = await queue(['routes.restore', { mode: 'soft', routeId: KARMA }])
    await upload()

    expect(sent.map((body) => [body.name, body.id])).toEqual([
      ['routes.create', undo],
      ['routes.update', ids[1]],
      ['routes.move', ids[2]],
      ['favorites.set', ids[3]],
      ['topos.saveLines', ids[4]],
    ])
  })

  it('bring a sector back without the block deleted before it', async () => {
    await queue(
      sector,
      ...[UFO, OTHER, THIRD].map((uuid) => block(uuid, NEW)),
      deleted('blocks', OTHER),
      deleted('areas', NEW),
    )
    await upload()
    await queue(['areas.restore', { areaId: NEW, mode: 'soft' }])

    await upload()

    expect(names()).toEqual(['areas.create', 'blocks.create', 'blocks.create', 'blocks.create', 'blocks.delete'])
    expect(sent.at(-1)?.args).toEqual({ id: OTHER })
  })
})

describe('a photo deleted on the device', () => {
  const upload = () => createUploader({ entries: queueable, send })(db)
  const lines = async () => (await db.getAll('select 1 from topo_routes where topo_fk = 9')).length

  beforeEach(async () => {
    await db.execute(`insert into blocks (id, nid, area_fk, name, "order", region_fk) values (?, 5, 3, 'Ufo', 0, 1)`, [
      BLOCK,
    ])
    await db.execute(`insert into routes (id, nid, block_fk, name, region_fk) values (?, 7, 5, 'Karma', 1)`, [ROUTE])
    await db.execute(`insert into topos (id, nid, block_fk, region_fk) values ('9', 9, 5, 1)`)
    await db.execute(
      `insert into topo_routes (id, nid, path, route_fk, topo_fk, top_type, region_fk) values ('91', 91, 'M0.1,0.9 L0.4,0.1', 7, 9, 'top', 1)`,
    )
    state.answers = []
  })

  it('leaves with its lines at once, and sends a line save queued before it first', async () => {
    const was = { path: 'M0.1,0.9 L0.4,0.1', topType: 'top' }
    const line = { path: 'M0.2,0.9 L0.5,0.1', topType: 'top' }
    await run('topos.saveLines', queueable['topos.saveLines'], { changes: [{ line, routeFk: ROUTE, was }], topoId: 9 })
    await run('topos.delete', queueable['topos.delete'], { id: 9 })

    expect(await db.getAll('select 1 from topos where nid = 9')).toEqual([])
    expect(await lines()).toBe(0)

    state.answers = [
      { json: {}, ok: true, status: 200 },
      { json: {}, ok: true, status: 200 },
    ]
    await upload()

    expect(sent.map((body) => [body.name, body.args])).toEqual([
      ['topos.saveLines', { changes: [{ line, routeFk: ROUTE, was }], topoId: 9 }],
      ['topos.delete', { id: 9 }],
    ])
  })
})
