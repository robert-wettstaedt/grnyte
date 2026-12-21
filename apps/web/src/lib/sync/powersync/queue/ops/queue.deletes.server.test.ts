import { areaDeleteQueue, areaRestoreQueue } from '$lib/entities/guidebook/area/write/queue'
import { blockDeleteQueue, blockRestoreQueue } from '$lib/entities/guidebook/block/write/queue'
import { routeDeleteQueue, routeRestoreQueue } from '$lib/entities/guidebook/route/write/queue'
import { ascentDeleteQueue, ascentQueue } from '@grnyte/shared/entities/logbook/ascent/queue'
import { createUploader, enqueue, type QueueEntry } from '@grnyte/shared/queue/queue'
import { db, send, sent, state } from '@grnyte/shared/queue/queue.harness'
import { beforeEach, describe, expect, it } from 'vitest'
import { queueable } from '../contract/queueable'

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
