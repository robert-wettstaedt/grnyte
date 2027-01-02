import { areaCreateQueue, areaQueue } from '@grnyte/shared/entities/guidebook/area/queue'
import { blockCreateQueue, blockGeolocationQueue } from '@grnyte/shared/entities/guidebook/block/queue'
import { routeCreateQueue } from '@grnyte/shared/entities/guidebook/route/queue'
import { topoLinesQueue } from '@grnyte/shared/entities/guidebook/topo/queue'
import { ascentQueue } from '@grnyte/shared/entities/logbook/ascent/queue'
import { createUploader, enqueue, queuedIntents, requeueGroup, type QueueEntry } from '@grnyte/shared/queue/queue'
import { db, reopen, send, sent, state } from '@grnyte/shared/queue/queue.harness'
import { sharedQueueable as queueable } from '@grnyte/shared/queue/queueable'
import { beforeEach, describe, expect, it } from 'vitest'

const PARENT = '0b6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d70'
const SECTOR = '0b6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d71'

type AreaCreate = { description?: string; name: string; parentFk: string; regionFk: string; uuid: string }
const entry = areaCreateQueue as QueueEntry<AreaCreate>
const args = (parentFk: string): AreaCreate => ({ name: 'Wolfsschlucht', parentFk, regionFk: '1', uuid: SECTOR })

const children = (parent: number) =>
  db.getAll<{ id: string; name: string; nid: number; pending: number; region_fk: number }>(
    'select id, name, nid, pending, region_fk from areas where parent_fk = ?',
    [parent],
  )

describe('the area create entry', () => {
  beforeEach(async () => {
    await db.execute(`insert into users (id, nid, auth_user_fk) values ('2', 2, 'account')`)
    await db.execute(`insert into areas (id, nid, name, region_fk) values ('3', 3, 'Frankenjura', 1)`)
    await db.execute(`insert into areas (id, nid, name, region_fk, pending) values (?, -4, 'Neu', 1, 1)`, [PARENT])
  })

  it('opens the add form under its parent when refused, or the top-level one in its region', async () => {
    expect(await entry.reopen(args('3'), db)).toBe('/areas/3/add')
    expect(await entry.reopen({ ...args('3'), parentFk: '' }, db)).toBe('/areas/add?regionFk=1')
    expect(await entry.reopen(args('3'), db, 'parentFk')).toBe('/areas/add?regionFk=1')
  })

  it('opens no form under a parent that has left the device, unless it was refused for that parent', async () => {
    await db.execute(`delete from areas where nid = 3`)
    expect(await entry.reopen(args('3'), db)).toBeUndefined()
    expect(await entry.reopen(args('3'), db, 'parentFk')).toBe('/areas/add?regionFk=1')
  })

  it('shows the area at once under its parent, marked, under its device id', async () => {
    await enqueue(db, 'areas.create', entry, args('3'), 'account')

    const [made] = await children(3)
    expect(made).toMatchObject({ id: SECTOR, name: 'Wolfsschlucht', pending: 1, region_fk: 1 })
    expect(made.nid).toBeLessThan(0)
  })

  it('files under a parent made offline, which it waits for', async () => {
    await enqueue(db, 'areas.create', entry, args(PARENT), 'account')

    expect(await children(-4)).toHaveLength(1)
    expect([entry.creates?.(args(PARENT)), entry.refersTo?.(args(PARENT))]).toEqual([SECTOR, [PARENT]])
    expect(entry.refersTo?.(args('3'))).toBeUndefined()
  })

  it('turns an untyped parent into an area, as the server does', async () => {
    await enqueue(db, 'areas.create', entry, args('3'), 'account')

    expect(await db.get('select type from areas where nid = 3')).toEqual({ type: 'area' })
  })

  it('keeps one row when saved again after a refusal', async () => {
    await enqueue(db, 'areas.create', entry, args('3'), 'account')
    await enqueue(db, 'areas.create', entry, { ...args('3'), name: 'Bärenschlucht' }, 'account')

    expect((await children(3)).map((row) => row.name)).toEqual(['Bärenschlucht'])
  })

  it('names the area in a refusal, and the edit of it waits for its create', async () => {
    await enqueue(db, 'areas.create', entry, args('3'), 'account')

    expect(await entry.describe?.(args('3'), db)).toMatchObject({ kind: 'area', name: 'Wolfsschlucht', what: 'create' })
    expect((areaQueue as QueueEntry<{ id: string }>).refersTo?.({ id: SECTOR })).toEqual([SECTOR])
    expect((areaQueue as QueueEntry<{ id: string }>).refersTo?.({ id: '5' })).toBeUndefined()
  })
})

const BLOCK = '0b6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d72'
type BlockCreate = { areaId: string; description?: string; lat?: string; long?: string; name?: string; uuid: string }
const blockEntry = blockCreateQueue as QueueEntry<BlockCreate>
const block = (areaId: string, more: Partial<BlockCreate> = {}): BlockCreate => ({
  areaId,
  name: 'Ufo',
  uuid: BLOCK,
  ...more,
})
const blocksIn = (area: number) =>
  db.getAll<{ id: string; name: string; nid: number; order: number; pending: number; region_fk: number }>(
    'select id, name, nid, "order", pending, region_fk from blocks where area_fk = ? and deleted_at is null order by "order"',
    [area],
  )

describe('the block create entry', () => {
  beforeEach(async () => {
    await db.execute(`insert into users (id, nid, auth_user_fk) values ('2', 2, 'account')`)
    await db.execute(`insert into areas (id, nid, name, region_fk) values ('3', 3, 'Wolfsschlucht', 1)`)
    await db.execute(`insert into areas (id, nid, name, region_fk, pending) values (?, -4, 'Neu', 1, 1)`, [PARENT])
    // A deleted block keeps no slot: the next one takes 1, after the live one.
    await db.execute(`insert into blocks (id, nid, area_fk, name, "order", region_fk) values ('7', 7, 3, 'Riff', 0, 1)`)
    await db.execute(
      `insert into blocks (id, nid, area_fk, name, "order", region_fk, deleted_at) values ('8', 8, 3, 'Alt', 1, 1, '2026-01-01')`,
    )
  })

  it('opens the add form in its sector when refused, with its pin', async () => {
    expect(await blockEntry.reopen(block('3'), db)).toBe('/areas/3/blocks/add')
    expect(await blockEntry.reopen(block(PARENT, { lat: '49.1', long: '11.5' }), db)).toBe(
      `/areas/${PARENT}/blocks/add?lat=49.1&long=11.5`,
    )
    // Its sector is gone, so its region comes from the device's copy of it, while that is there.
    expect(await blockEntry.reopen(block('3', { lat: '49.1', long: '11.5' }), db, 'areaId')).toBe(
      '/blocks/add?lat=49.1&long=11.5&regionFk=1',
    )
    expect(await blockEntry.reopen(block('99'), db, 'areaId')).toBe('/blocks/add')
  })

  it('shows the block at once at the end of its sector, marked, and makes the area a sector', async () => {
    await enqueue(db, 'blocks.create', blockEntry, block('3'), 'account')

    const made = (await blocksIn(3)).find((row) => row.id === BLOCK)
    expect(made).toMatchObject({ name: 'Ufo', order: 1, pending: 1, region_fk: 1 })
    expect(made!.nid).toBeLessThan(0)
    expect(await db.get('select type from areas where nid = 3')).toEqual({ type: 'sector' })
  })

  it('files under a sector made offline, by its device id, which it waits for', async () => {
    await enqueue(db, 'blocks.create', blockEntry, block(PARENT), 'account')

    expect(await blocksIn(-4)).toMatchObject([{ id: BLOCK, order: 0 }])
    expect(blockEntry.refersTo?.(block(PARENT))).toEqual([PARENT])
    expect(blockEntry.creates?.(block(PARENT))).toBe(BLOCK)
  })

  it('pins the block when the form placed it', async () => {
    await enqueue(db, 'blocks.create', blockEntry, block('3', { lat: '49.1', long: '11.5' }), 'account')

    expect(
      await db.get(
        'select g.lat, g.long, g.block_fk = b.nid as linked from blocks b join geolocations g on g.nid = b.geolocation_fk where b.id = ?',
        [BLOCK],
      ),
    ).toEqual({ lat: 49.1, linked: 1, long: 11.5 })
  })

  it('moves the pin of a block made offline by its device id, which the move waits for', async () => {
    await enqueue(db, 'blocks.create', blockEntry, block('3'), 'account')
    const move = { id: BLOCK, lat: 49.2, long: 11.6, was: null }
    await enqueue(db, 'blocks.setGeolocation', blockGeolocationQueue, move, 'account')

    expect(
      await db.get(
        'select g.lat, g.long from blocks b join geolocations g on g.nid = b.geolocation_fk where b.id = ?',
        [BLOCK],
      ),
    ).toEqual({ lat: 49.2, long: 11.6 })
    expect(blockGeolocationQueue.refersTo?.(move)).toEqual([BLOCK])
  })

  it('keeps one row when saved again after a refusal', async () => {
    await enqueue(db, 'blocks.create', blockEntry, block('3'), 'account')
    await enqueue(db, 'blocks.create', blockEntry, block('3', { name: 'Ufo 2' }), 'account')

    expect((await blocksIn(3)).map((row) => [row.name, row.order])).toEqual([
      ['Riff', 0],
      ['Ufo 2', 1],
    ])
  })
})

const ROUTE = '0b6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d73'
type RouteCreate = {
  blockId: string
  firstAscensionists?: { name: string }[]
  gradeFk?: string
  name?: string
  rating?: string
  tags?: string[]
  uuid: string
}
const routeEntry = routeCreateQueue as QueueEntry<RouteCreate>
const route = (blockId: string, more: Partial<RouteCreate> = {}): RouteCreate => ({
  blockId,
  gradeFk: '12',
  name: 'Karma',
  rating: '2',
  uuid: ROUTE,
  ...more,
})

describe('the route create entry', () => {
  beforeEach(async () => {
    await db.execute(`insert into users (id, nid, auth_user_fk) values ('2', 2, 'account')`)
    // A block made offline in a sector made offline, under an uploaded area.
    await db.execute(`insert into areas (id, nid, name, region_fk) values ('3', 3, 'Frankenjura', 1)`)
    await db.execute(
      `insert into areas (id, nid, parent_fk, name, region_fk, pending) values (?, -4, 3, 'Neu', 1, 1)`,
      [PARENT],
    )
    await db.execute(
      `insert into blocks (id, nid, area_fk, name, "order", region_fk, pending) values (?, -5, -4, 'Ufo', 0, 1, 1)`,
      [BLOCK],
    )
  })

  it('opens the add form on its block when refused', async () => {
    expect(await routeEntry.reopen(route(BLOCK), db)).toBe(`/blocks/${BLOCK}/routes/add`)
    expect(await routeEntry.reopen(route(BLOCK), db, 'blockId')).toBe('/routes/add?regionFk=1')
  })

  it('shows the route at once on its block, with its grade, and under every area above it', async () => {
    await enqueue(db, 'routes.create', routeEntry, route(BLOCK), 'account')

    const made = await db.get<Record<string, unknown>>(
      'select area_fks, area_ids, block_fk, name, nid, pending, region_fk, user_grade_fk, user_rating from routes where id = ?',
      [ROUTE],
    )
    expect(made).toMatchObject({
      area_fks: '[3,-4]',
      area_ids: '^3$,^-4$',
      block_fk: -5,
      name: 'Karma',
      pending: 1,
      region_fk: 1,
      user_grade_fk: 12,
      user_rating: 2,
    })
    expect(made.nid).toBeLessThan(0)
    expect([routeEntry.creates?.(route(BLOCK)), routeEntry.refersTo?.(route(BLOCK))]).toEqual([ROUTE, [BLOCK]])
    expect(routeEntry.refersTo?.(route('9'))).toBeUndefined()
  })

  it('carries its tags and first ascensionists', async () => {
    await enqueue(
      db,
      'routes.create',
      routeEntry,
      route(BLOCK, { firstAscensionists: [{ name: 'Wolfgang' }], tags: ['crimpy'] }),
      'account',
    )

    const { nid } = await db.get<{ nid: number }>('select nid from routes where id = ?', [ROUTE])
    expect(await db.getAll('select tag_fk from routes_to_tags where route_fk = ?', [nid])).toEqual([
      { tag_fk: 'crimpy' },
    ])
    expect(
      await db.getAll(
        'select fa.name from routes_to_first_ascensionists link join first_ascensionists fa on fa.nid = link.first_ascensionist_fk where link.route_fk = ?',
        [nid],
      ),
    ).toEqual([{ name: 'Wolfgang' }])
  })

  it('keeps one row, and one set of tags, when saved again after a refusal', async () => {
    await enqueue(db, 'routes.create', routeEntry, route(BLOCK, { tags: ['crimpy'] }), 'account')
    await enqueue(db, 'routes.create', routeEntry, route(BLOCK, { name: 'Karma 2', tags: ['crimpy'] }), 'account')

    expect(await db.getAll('select name from routes')).toEqual([{ name: 'Karma 2' }])
    expect(await db.getAll('select tag_fk from routes_to_tags')).toEqual([{ tag_fk: 'crimpy' }])
  })
})

describe('a sector built offline', () => {
  const ASCENT = '0b6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'
  const ok = { json: { data: { id: 1 } }, ok: true, status: 200 } as const
  const refusal = { json: { message: 'nope' }, ok: false, status: 400 } as const
  const ascent = { dateTime: '2026-10-01', routeId: ROUTE, type: 'flash' as const, uuid: ASCENT }

  beforeEach(async () => {
    await db.execute(`insert into users (id, nid, auth_user_fk) values ('2', 2, 'account')`)
    await db.execute(`insert into areas (id, nid, name, region_fk) values ('3', 3, 'Frankenjura', 1)`)
    const build = [
      ['areas.create', { name: 'Neu', parentFk: '3', regionFk: '1', uuid: SECTOR }],
      ['blocks.create', { areaId: SECTOR, name: 'Ufo', uuid: BLOCK }],
      ['routes.create', { blockId: BLOCK, name: 'Karma', uuid: ROUTE }],
      ['ascents.create', ascent],
    ] as const
    for (const [name, args] of build) await enqueue(db, name, queueable[name], args as never, 'account')
  })
  const upload = () => createUploader({ entries: queueable, send })(db)
  const sentNames = () => sent.map((body) => body.name)

  it('shows each under its parent, and sends them in the order they were made', async () => {
    expect(
      await db.get('select r.name from ascents a join routes r on r.nid = a.route_fk where a.id = ?', [ASCENT]),
    ).toEqual({
      name: 'Karma',
    })
    state.answers = [ok]
    await upload()

    expect(sentNames()).toEqual(['areas.create', 'blocks.create', 'routes.create', 'ascents.create'])
  })

  it('refuses all of it, unsent, when the sector is refused', async () => {
    state.answers = [refusal]
    await upload()

    expect(sentNames()).toEqual(['areas.create'])
    expect(
      await db.getAll<{ status: string }>("select status from write_outcomes where status = 'refused'"),
    ).toHaveLength(4)
  })

  it('keeps every write of the group as it was queued, under the refused sector, across a reload', async () => {
    const queued = (await queuedIntents(db)).sort((a, b) => a.name.localeCompare(b.name))
    state.answers = [refusal]
    await upload()
    await reopen()

    const kept = await db.getAll<{ args: string; cause: null | string; id: string; name: string }>(
      `select id, name, args, cause from write_outcomes where status = 'refused' order by name`,
    )
    const sector = kept.find((row) => row.name === 'areas.create')!
    expect(kept.map(({ args, name }) => ({ args: JSON.parse(args), name }))).toEqual(
      queued.map(({ args, name }) => ({ args: JSON.parse(args), name })),
    )
    expect(kept.filter((row) => row.id !== sector.id).every((row) => row.cause === sector.id)).toBe(true)
  })

  it('saved again under a new name, sends the sector, then the rest in their order, and clears the notice', async () => {
    state.answers = [refusal]
    await upload()
    const { id } = await db.get<{ id: string }>(`select id from write_outcomes where name = 'areas.create'`)
    sent.length = 0

    const renamed = { name: 'Neu 2', parentFk: '3', regionFk: '1', uuid: SECTOR }
    await enqueue(db, 'areas.create', queueable['areas.create'], renamed as never, 'account')
    await requeueGroup(db, id, queueable, 'account')
    state.answers = [ok, ok, ok, ok]
    await upload()

    expect(sent.map(({ args, name }) => [name, (args as { name?: string }).name])).toEqual([
      ['areas.create', 'Neu 2'],
      ['blocks.create', 'Ufo'],
      ['routes.create', 'Karma'],
      ['ascents.create', undefined],
    ])
    expect(await db.getAll(`select 1 from write_outcomes where status = 'refused'`)).toEqual([])
  })

  it('names an offline route from an ascent or a topo line on it', () => {
    expect(ascentQueue.refersTo?.(ascent)).toEqual([ROUTE])
    expect(ascentQueue.refersTo?.({ ...ascent, routeId: '5' })).toBeUndefined()
    const lines = {
      changes: [
        { line: { path: 'M0 0', topType: 'top' }, routeFk: ROUTE, was: null },
        { line: null, routeFk: 5, was: { path: 'M0 0', topType: 'top' } },
      ],
      topoId: 9,
    }
    expect(topoLinesQueue.refersTo?.(lines as never)).toEqual([ROUTE])
  })
})

describe('an ascent logged offline and edited before it uploads', () => {
  const LOGGED = '0b6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d80'
  const ok = { json: { data: { id: 1 } }, ok: true, status: 200 } as const
  const refusal = { json: { message: 'nope' }, ok: false, status: 400 } as const
  const logged = { dateTime: '2026-10-01', notes: 'wet', routeId: '5', type: 'flash' as const, uuid: LOGGED }
  const edited = { ...logged, id: LOGGED, notes: 'wet, slopey', was: { notes: 'wet' } }

  beforeEach(async () => {
    await db.execute(`insert into users (id, nid, auth_user_fk) values ('2', 2, 'account')`)
    await db.execute(`insert into routes (id, nid, name, region_fk) values ('5', 5, 'Karma', 1)`)
    await enqueue(db, 'ascents.create', queueable['ascents.create'], logged as never, 'account')
    await enqueue(db, 'ascents.update', queueable['ascents.update'], edited as never, 'account')
  })
  const upload = () => createUploader({ entries: queueable, send })(db)

  it('shows the edit at once on the row, which waits on its create, and sends both in order', async () => {
    expect(await db.get('select notes from ascents where id = ?', [LOGGED])).toEqual({ notes: 'wet, slopey' })
    expect(queueable['ascents.update'].refersTo?.(edited as never)).toEqual([LOGGED])
    state.answers = [ok, ok]
    await upload()

    expect(sent.map((body) => body.name)).toEqual(['ascents.create', 'ascents.update'])
  })

  it('holds the edit unsent under a refused create, its text the logged notes then the edited ones', async () => {
    state.answers = [refusal]
    await upload()

    expect(sent.map((body) => body.name)).toEqual(['ascents.create'])
    const kept = await db.getAll<{ args: string; cause: null | string; id: string; name: string }>(
      `select id, name, args, cause from write_outcomes where status = 'refused' order by name`,
    )
    const [create, edit] = kept
    expect(edit.cause).toBe(create.id)
    expect(kept.map(({ args, name }) => queueable[name].text?.(JSON.parse(args) as never))).toEqual([
      'wet',
      'wet, slopey',
    ])
  })

  it('saved again, sends the create and then the edit, so the server ends with the edited notes', async () => {
    state.answers = [refusal]
    await upload()
    const { id } = await db.get<{ id: string }>(`select id from write_outcomes where name = 'ascents.create'`)
    sent.length = 0

    await enqueue(db, 'ascents.create', queueable['ascents.create'], logged as never, 'account')
    await requeueGroup(db, id, queueable, 'account')
    state.answers = [ok, ok]
    await upload()

    expect(sent.map(({ args, name }) => [name, (args as { notes?: string }).notes])).toEqual([
      ['ascents.create', 'wet'],
      ['ascents.update', 'wet, slopey'],
    ])
  })
})
