import { blockGeolocationQueue } from '$lib/entities/guidebook/block/write/queue'
import { toRouteDetail } from '$lib/entities/guidebook/route/model/mapper'
import { toRouteRow, type SyncedRoute } from '$lib/entities/guidebook/route/model/resources.svelte'
import { topoLinesQueue } from '$lib/entities/guidebook/topo/write/queue'
import { areaQueue } from '@grnyte/shared/entities/guidebook/area/queue'
import { blockQueue } from '@grnyte/shared/entities/guidebook/block/queue'
import { routeQueue } from '@grnyte/shared/entities/guidebook/route/queue'
import { ascentEditQueue } from '@grnyte/shared/entities/logbook/ascent/queue'
import { MAP_SQL, ROUTES_BY_ID_SQL } from '@grnyte/shared/powersync/sql'
import { createUploader, enqueue, type QueueEntry } from '@grnyte/shared/queue/queue'
import { db, log, outcomes, send, sent, state, type Answer } from '@grnyte/shared/queue/queue.harness'
import { beforeEach, describe, expect, it } from 'vitest'

describe('the area entry', () => {
  type AreaEdit = {
    description: string
    id: string
    name: string
    regionFk: string
    was?: { description?: string; name?: string }
  }
  const entry = areaQueue as QueueEntry<AreaEdit>
  const args: AreaEdit = {
    description: 'Sunny slabs.',
    id: '5',
    name: 'Bärenschlucht',
    regionFk: '1',
    was: { name: 'Wolfsschlucht' },
  }

  beforeEach(async () => {
    // The description changed on the server after the form opened; the edit did not touch it.
    await db.execute(`insert into areas (id, nid, name, description) values ('5', 5, 'Wolfsschlucht', 'Shady.')`)
  })

  it('shows the changed fields on the device row, marked, and keeps the ones it did not change', async () => {
    await enqueue(db, 'areas.update', entry, args, 'account')

    expect(await db.get('select name, description, pending from areas where nid = 5')).toEqual({
      description: 'Shady.',
      name: 'Bärenschlucht',
      pending: 1,
    })
  })

  it('chains on the area, and reopens its form while it is on the device', async () => {
    expect(entry.subject?.(args)).toBe('areas:5')
    expect(await entry.reopen(args, db)).toBe('/areas/5/edit')

    await db.execute(`delete from areas where id = '5'`)
    expect(await entry.reopen(args, db)).toBeUndefined()
  })
})

describe('the ascent edit entry', () => {
  type AscentEdit = Record<string, unknown> & { id: string; routeId: string; was?: Record<string, unknown> }
  const entry = ascentEditQueue as QueueEntry<AscentEdit>
  const args: AscentEdit = {
    dateTime: '2026-10-01',
    gradeFk: '12',
    id: '9',
    notes: 'Heel hook left.',
    rating: '2',
    routeId: '4',
    type: 'redpoint',
    was: { notes: '', rating: '1' },
  }

  beforeEach(async () => {
    // The grade changed on the server after the form opened; the edit did not touch it.
    await db.execute(`insert into routes (id, nid, name) values ('4', 4, 'Karma')`)
    await db.execute(
      `insert into ascents (id, nid, route_fk, grade_fk, notes, rating, type) values ('9', 9, 4, 10, null, 1, 'flash')`,
    )
  })

  it('shows the changed fields on the device row, marked, and keeps the ones it did not change', async () => {
    await enqueue(db, 'ascents.update', entry, args, 'account')

    expect(await db.get('select grade_fk, notes, rating, type, pending from ascents where nid = 9')).toEqual({
      grade_fk: 10,
      notes: 'Heel hook left.',
      pending: 1,
      rating: 2,
      type: 'flash',
    })
  })

  it('chains on the ascent, names its route, offers its notes, and reopens its form while it is on the device', async () => {
    expect(entry.subject?.(args)).toBe('ascents:9')
    expect(await entry.describe?.(args, db)).toEqual({ kind: 'ascent', name: 'Karma', page: 'ascents:9', what: 'edit' })
    expect(entry.text?.(args)).toBe('Heel hook left.')
    expect(await entry.reopen(args, db)).toBe('/ascents/9/edit')

    await db.execute(`delete from ascents where id = '9'`)
    expect(await entry.reopen(args, db)).toBeUndefined()
  })

  it('refuses a second edit unsent under the first when the server refuses the first', async () => {
    state.answers = [{ json: { message: 'nope' }, ok: false, status: 400 }]
    const first = await enqueue(db, 'ascents.update', entry, args, 'account')
    const second = await enqueue(db, 'ascents.update', entry, { ...args, notes: 'Toe hook.' }, 'account')

    await createUploader({ entries: { 'ascents.update': entry }, send })(db)

    expect(sent.map((body) => body.id)).toEqual([first])
    const held = await db.get<{ cause: null | string }>('select cause from write_outcomes where id = ?', [second])
    expect(held.cause).toBe(first)
  })
})

describe('the route entry', () => {
  type Climber = { name: string; userFk?: string }
  type RouteEdit = Record<string, unknown> & { id: string; was?: Record<string, unknown> }
  const entry = routeQueue as QueueEntry<RouteEdit>
  const AUTH = '11111111-1111-4111-8111-111111111111'
  const args: RouteEdit = {
    blockId: '3',
    description: '',
    firstAscensionists: [
      { name: 'Cleo', userFk: '' },
      { name: 'Dora', userFk: '' },
    ],
    gradeFk: '12',
    id: '4',
    name: 'Karma',
    tags: ['slab', 'crimpy'],
    was: {
      firstAscensionists: [
        { name: 'Ana', userFk: '' },
        { name: 'Cleo', userFk: '' },
      ],
      gradeFk: '10',
      tags: ['crimpy', 'roof'],
    },
  }
  const tags = async () =>
    (await db.getAll<{ tag_fk: string }>('select tag_fk from routes_to_tags where route_fk = 4 order by tag_fk')).map(
      (row) => row.tag_fk,
    )
  const climbers = () =>
    db.getAll<{ name: string; nid: number }>(
      `select fa.name, fa.nid from routes_to_first_ascensionists link
         join first_ascensionists fa on fa.nid = link.first_ascensionist_fk
        where link.route_fk = 4 order by lower(fa.name)`,
    )

  beforeEach(async () => {
    await db.execute('insert into users (id, nid, auth_user_fk) values (?, 3, ?)', ['3', AUTH])
    await db.execute(
      `insert into routes (id, nid, name, description, grade_fk, region_fk, block_fk) values ('4', 4, 'Karma', 'Old.', 10, 2, 3)`,
    )
    // A tag and a climber someone else added after the form opened; the edit must keep them.
    for (const tag of ['crimpy', 'roof', 'pumpy']) {
      await db.execute(`insert into routes_to_tags (id, route_fk, tag_fk, region_fk) values (?, 4, ?, 2)`, [tag, tag])
    }
    for (const [nid, name] of [
      [21, 'Ana'],
      [22, 'Cleo'],
      [23, 'Eve'],
      [24, 'dora'],
    ] as const) {
      await db.execute(`insert into first_ascensionists (id, nid, name, region_fk) values (?, ?, ?, 2)`, [
        String(nid),
        nid,
        name,
      ])
    }
    for (const fa of [21, 22, 23]) {
      await db.execute(
        `insert into routes_to_first_ascensionists (id, nid, route_fk, first_ascensionist_fk, region_fk) values (?, ?, 4, ?, 2)`,
        [String(fa), fa, fa],
      )
    }
  })

  it('shows the changed fields and its own list adds and removes, and keeps the rest', async () => {
    await enqueue(db, 'routes.update', entry, args, AUTH)

    expect(await db.get('select name, description, grade_fk, pending from routes where nid = 4')).toEqual({
      description: 'Old.',
      grade_fk: 12,
      name: 'Karma',
      pending: 1,
    })
    expect(await tags()).toEqual(['crimpy', 'pumpy', 'slab'])
    // Dora matches the region's climber by name, case ignored.
    expect(await climbers()).toEqual([
      { name: 'Cleo', nid: 22 },
      { name: 'dora', nid: 24 },
      { name: 'Eve', nid: 23 },
    ])
  })

  it('reads back through the route resource as the edit, marked pending', async () => {
    await enqueue(db, 'routes.update', entry, args, AUTH)

    const [row] = await db.getAll<SyncedRoute>(ROUTES_BY_ID_SQL, [JSON.stringify([4])])
    expect(toRouteDetail(toRouteRow(row))).toMatchObject({ pending: true, rawGradeFk: 12 })
  })

  it('adds a new climber as a device row that cannot be taken for a server one', async () => {
    const climbersNow = args.firstAscensionists as Climber[]
    await enqueue(db, 'routes.update', entry, { ...args, firstAscensionists: [...climbersNow, { name: 'Zoe' }] }, AUTH)

    const zoe = (await climbers()).find((row) => row.name === 'Zoe')
    expect(zoe?.nid).toBeLessThan(0)
  })

  it('finds the climber of the region by a name with a capital umlaut', async () => {
    await db.execute(`insert into first_ascensionists (id, nid, name, region_fk) values ('25', 25, 'Örjan', 2)`)
    await enqueue(db, 'routes.update', entry, { ...args, firstAscensionists: [{ name: 'Örjan' }] }, AUTH)

    expect(await climbers()).toContainEqual({ name: 'Örjan', nid: 25 })
    expect(await db.getAll(`select nid from first_ascensionists where name = 'Örjan'`)).toEqual([{ nid: 25 }])
  })

  it('keeps the link of the own account when it is chosen again under another name', async () => {
    await db.execute('update first_ascensionists set user_fk = 3 where nid = 21')
    await enqueue(
      db,
      'routes.update',
      entry,
      { ...args, firstAscensionists: [{ name: 'Ana B.', userFk: '3' }, { name: 'Cleo' }] },
      AUTH,
    )

    expect((await climbers()).map((row) => row.nid)).toEqual([21, 22, 23])
  })

  it('chains on the route, and reopens its form while it is on the device', async () => {
    expect(entry.subject?.(args)).toBe('routes:4')
    expect(await entry.reopen(args, db)).toBe('/routes/4/edit')

    await db.execute(`delete from routes where id = '4'`)
    expect(await entry.reopen(args, db)).toBeUndefined()
  })
})

describe('the block entries', () => {
  type BlockEdit = Record<string, unknown> & { id: number | string; was?: null | Record<string, unknown> }
  const update = blockQueue as QueueEntry<BlockEdit>
  const setLocation = blockGeolocationQueue as QueueEntry<BlockEdit>
  const form = { areaId: '2', description: 'Old.', id: '7', name: 'Ufo' }
  /** The pin as the explore map reads it. */
  const mapPin = async (): Promise<Record<string, unknown>> => {
    const row = await db.get<{ geolocation: null | string; pending: number }>(
      `select geolocation, pending from (${MAP_SQL}) where nid = 7`,
    )
    return { ...(JSON.parse(row.geolocation ?? 'null') as Record<string, unknown>), pending: row.pending }
  }

  beforeEach(async () => {
    await db.execute(
      `insert into blocks (id, nid, name, description, area_fk, region_fk) values ('7', 7, 'Ufo', 'Old.', 2, 1)`,
    )
  })

  it('gives a block its first pin under a device id the map reads at once', async () => {
    await enqueue(db, 'blocks.setGeolocation', setLocation, { id: 7, lat: 49.1, long: 11.5, was: null }, 'account')

    const pin = await mapPin()
    expect(pin).toMatchObject({ estimated: 0, lat: 49.1, long: 11.5, pending: 1 })
    expect(pin.nid).toBeLessThan(0)
  })

  it('moves a pin in place, keeping its estimate, and the form edit changes only what it names', async () => {
    await db.execute(
      `insert into geolocations (id, nid, block_fk, lat, long, estimated, region_fk) values ('9', 9, 7, 1, 2, 1, 1)`,
    )
    await db.execute('update blocks set geolocation_fk = 9 where nid = 7')

    await enqueue(
      db,
      'blocks.setGeolocation',
      setLocation,
      { id: 7, lat: 49.1, long: 11.5, was: { lat: 1, long: 2 } },
      'account',
    )
    expect(await mapPin()).toEqual({ estimated: 1, lat: 49.1, long: 11.5, nid: 9, pending: 1 })

    await enqueue(db, 'blocks.update', update, { ...form, name: 'Ufo 2', was: { name: 'Ufo' } }, 'account')
    expect(await db.get('select name, description from blocks where nid = 7')).toEqual({
      description: 'Old.',
      name: 'Ufo 2',
    })
    expect(await mapPin()).toMatchObject({ lat: 49.1, nid: 9 })
  })

  it('removes the pin when the form edit takes it away', async () => {
    await db.execute(
      `insert into geolocations (id, nid, block_fk, lat, long, estimated, region_fk) values ('9', 9, 7, 1, 2, 0, 1)`,
    )
    await db.execute('update blocks set geolocation_fk = 9 where nid = 7')

    await enqueue(
      db,
      'blocks.update',
      update,
      { ...form, was: { pin: { estimated: false, lat: 1, long: 2 } } },
      'account',
    )

    expect(await mapPin()).toEqual({ pending: 1 })
    expect(await db.getAll('select 1 from geolocations')).toEqual([])
  })

  it('chain on the block, and reopen its edit form, which restores a name and a pin, while it is on the device', async () => {
    const pinArgs = { id: 7, lat: 1, long: 2 }
    expect([update.subject?.(form), setLocation.subject?.(pinArgs)]).toEqual(['blocks:7', 'blocks:7'])
    expect([await update.reopen(form, db), await setLocation.reopen(pinArgs, db)]).toEqual([
      '/blocks/7/edit',
      '/blocks/7/edit',
    ])

    await db.execute(`delete from blocks where id = '7'`)
    expect(await update.reopen(form, db)).toBeUndefined()
  })
})

describe('the topo lines entry', () => {
  type Line = { path: string; topType: 'top' | 'topout' }
  type Save = { changes: { line: Line | null; routeFk: number | string; was: Line | null }[]; topoId: number }
  const entry = topoLinesQueue as QueueEntry<Save>
  const args: Save = {
    changes: [
      {
        line: { path: 'M0.1,0.9 L0.5,0.1 Z', topType: 'topout' },
        routeFk: 4,
        was: { path: 'M0.1,0.9 L0.4,0.1 Z', topType: 'top' },
      },
      { line: { path: 'M0.2,0.9 L0.6,0.1 Z', topType: 'top' }, routeFk: 8, was: null },
      // The editor never shows the path-less row: an erase leaves it, as the server does.
      { line: null, routeFk: 6, was: null },
    ],
    topoId: 9,
  }
  const lines = () =>
    db.getAll<{ nid: number; path: null | string; route_fk: number; top_type: string }>(
      'select nid, path, route_fk, top_type from topo_routes where topo_fk = 9 order by route_fk',
    )

  beforeEach(async () => {
    await db.execute(`insert into topos (id, nid, block_fk, region_fk) values ('9', 9, 7, 1)`)
    for (const route of [4, 5, 6, 8]) {
      await db.execute('insert into routes (id, nid, block_fk, region_fk) values (?, ?, 7, 1)', [String(route), route])
    }
    const stored = [
      [41, 4, 'M0.1,0.9 L0.4,0.1 Z'],
      [51, 5, 'M0.3,0.9 L0.3,0.1 Z'],
      [61, 6, ''],
    ] as const
    for (const [nid, route, path] of stored) {
      await db.execute(
        `insert into topo_routes (id, nid, path, route_fk, topo_fk, top_type, region_fk) values (?, ?, ?, ?, 9, 'top', 1)`,
        [String(nid), nid, path, route],
      )
    }
  })

  it('redraws and draws under a device id at once, leaving routes it does not name, and marks the topo', async () => {
    await enqueue(db, 'topos.saveLines', entry, args, 'account')

    const rows = await lines()
    expect(rows.map(({ path, route_fk, top_type }) => [route_fk, path, top_type])).toEqual([
      [4, 'M0.1,0.9 L0.5,0.1 Z', 'topout'],
      [5, 'M0.3,0.9 L0.3,0.1 Z', 'top'],
      [6, '', 'top'],
      [8, 'M0.2,0.9 L0.6,0.1 Z', 'top'],
    ])
    expect(rows[0].nid).toBe(41)
    expect(rows[3].nid).toBeLessThan(0)
    expect(await db.get('select pending from topos where nid = 9')).toEqual({ pending: 1 })
  })

  it('erases a line it names', async () => {
    const erase = {
      changes: [{ line: null, routeFk: 5, was: { path: 'M0.3,0.9 L0.3,0.1 Z', topType: 'top' } }],
      topoId: 9,
    }

    await enqueue(db, 'topos.saveLines', entry, erase as Save, 'account')

    expect((await lines()).map((row) => row.route_fk)).toEqual([4, 6])
  })

  it('draws a line for a route named by its uuid under the device serial it joins on', async () => {
    const uuid = '3e9c5f6a-0b1d-4e2f-9a4b-5c6d7e8f9a01'
    await db.execute('insert into routes (id, nid, block_fk, region_fk) values (?, -3, 7, 1)', [uuid])
    const byUuid: Save = {
      changes: [{ line: { path: 'M0.4,0.9 L0.7,0.1 Z', topType: 'top' }, routeFk: uuid, was: null }],
      topoId: 9,
    }

    await enqueue(db, 'topos.saveLines', entry, byUuid, 'account')

    expect((await lines()).map((row) => row.route_fk)).toEqual([-3, 4, 5, 6])
  })

  it('chains on the topo, and reopens the editor on that photo while it is on the device', async () => {
    expect(entry.subject?.(args)).toBe('topos:9')
    expect(await entry.reopen(args, db)).toBe('/blocks/7/topos/edit?topo=9')

    await db.execute(`delete from topos where id = '9'`)
    expect(await entry.reopen(args, db)).toBeUndefined()
  })
})

describe('edits of one entity', () => {
  const quiet = { apply: async () => {}, reopen: async () => undefined }
  const entries: Record<string, QueueEntry<{ id: number }>> = {
    'blocks.update': { ...quiet, subject: ({ id }) => `blocks:${id}` },
    'routes.update': { ...quiet, subject: ({ id }) => `routes:${id}` },
  }
  const edit = (name: keyof typeof entries, id: number) => enqueue(db, name, entries[name], { id }, 'account')
  const uploadAll = () => createUploader({ entries, send })(db)
  const cause = async (id: string) =>
    (await db.get<{ cause: null | string }>('select cause from write_outcomes where id = ?', [id])).cause

  it('refuses a later edit of a refused route unsent under its root, and sends every other write', async () => {
    state.answers = [
      { json: { field: 'gradeFk', message: '{"message":"queued_fieldChanged"}' }, ok: false, status: 409 },
      { json: { data: null }, ok: true, status: 200 },
    ]
    const first = await edit('routes.update', 4)
    const second = await edit('routes.update', 4)
    const block = await edit('blocks.update', 4)
    const ascent = await log('on route 4')

    await uploadAll()

    expect(sent.map((body) => body.id)).toEqual([first, block, ascent])
    expect((await outcomes(second))[0]?.status).toBe('refused')
    expect(await cause(second)).toBe(first)
  })

  it('sends edits made after the pass that refused one: the server applies one and refuses one under its own notice', async () => {
    const refused = { json: { field: 'gradeFk', message: '{"message":"queued_fieldChanged"}' }, ok: false, status: 409 }
    state.answers = [refused]
    await edit('routes.update', 4)
    await uploadAll()

    state.answers = [{ json: { data: null }, ok: true, status: 200 }, refused]
    const otherField = await edit('routes.update', 4)
    const sameField = await edit('routes.update', 4)
    await uploadAll()

    expect(sent.slice(1).map((body) => body.id)).toEqual([otherField, sameField])
    expect((await outcomes(otherField))[0]?.status).toBe('applied')
    expect((await outcomes(sameField))[0]?.status).toBe('refused')
    expect(await cause(sameField)).toBeNull()
  })

  it('sends an edit queued after the refusal, though a write held that pass before the queue emptied', async () => {
    state.answers = [
      { json: { field: 'gradeFk', message: '{"message":"queued_fieldChanged"}' }, ok: false, status: 409 },
      undefined as unknown as Answer,
    ]
    await edit('routes.update', 4)
    await log('held')
    await expect(uploadAll()).rejects.toThrow()

    state.answers = [{ json: { data: null }, ok: true, status: 200 }]
    const corrected = await edit('routes.update', 4)
    await uploadAll()

    expect(sent.at(-1)?.id).toBe(corrected)
    expect((await outcomes(corrected))[0]?.status).toBe('applied')
  })

  it.each([
    ['sends the next edit of a route whose earlier edit applied', { json: { data: null }, ok: true, status: 200 }, 2],
    [
      'refuses the next edit unsent, also when it was the last write queued',
      { json: { field: 'gradeFk', message: '{"message":"queued_fieldChanged"}' }, ok: false, status: 409 },
      1,
    ],
  ])('%s', async (_, answer, count) => {
    state.answers = [answer]
    const first = await edit('routes.update', 4)
    const second = await edit('routes.update', 4)

    await uploadAll()

    expect(sent.map((body) => body.id)).toEqual([first, second].slice(0, count))
  })
})
