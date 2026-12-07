import { areaQueue } from '$lib/entities/area/queue'
import { ascentQueue } from '$lib/entities/ascent/queue'
import { blockLocationQueue, blockQueue } from '$lib/entities/block/queue'
import { toNotification, type NotificationRow } from '$lib/entities/notification/mapper'
import { markFeedSeenQueue, markReadQueue } from '$lib/entities/notification/queue'
import { deleteCommentQueue, postCommentQueue, reactionQueue, restoreCommentQueue } from '$lib/entities/reaction/queue'
import { toRouteDetail } from '$lib/entities/route/mapper'
import { routeQueue } from '$lib/entities/route/queue'
import { toRouteRow, type SyncedRoute } from '$lib/entities/route/resources.powersync.svelte'
import { topoLinesQueue } from '$lib/entities/topo/queue'
import { PowerSyncDatabase } from '@powersync/node'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cardRow, NOTIFICATION_ROW } from './cardTree'
import { toEventRow } from './eventRows'
import { deviceSchema } from './localTables'
import {
  answerOf,
  createUploader,
  enqueue,
  queuedChanges,
  queuedIntents,
  queuedWrites,
  type Outcome,
  type QueueEntry,
  type Sender,
} from './queue'
import { queueable, READ_STATE } from './queueable'
import { EVENTS_BY_ID_SQL, INBOX_SQL, MAP_SQL, ROUTES_BY_ID_SQL, UNREAD_SQL } from './sql'

// The queue on a real PowerSync file: `ps_crud`, insert-only and local-only tables behave as the device's do.
let dir: string
let db: PowerSyncDatabase

/** An entry that writes an optimistic ascent under the uuid its args carry. */
const ascentEntry: QueueEntry<{ notes: string; uuid: string }> = {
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
const reopen = async () => {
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

describe('enqueue', () => {
  it('writes the optimistic row and one intent in one upload transaction', async () => {
    const uuid = crypto.randomUUID()
    const id = await enqueue(db, 'ascents.create', ascentEntry, { notes: 'sent', uuid }, 'account')

    const transaction = await db.getNextCrudTransaction()
    expect(transaction?.crud.map((op) => [op.table, op.id])).toEqual([
      ['ascents', uuid],
      ['mutations', id],
    ])
    expect(transaction?.crud[1].opData).toMatchObject({
      args: JSON.stringify({ notes: 'sent', uuid }),
      name: 'ascents.create',
    })
    expect(await db.getAll('select notes from ascents where id = ?', [uuid])).toEqual([{ notes: 'sent' }])
  })
})

type Answer = Awaited<ReturnType<Sender>>
let sent: { args: unknown; id: string; name: string }[] = []
/** What the server answers each send, in order; the last one repeats. */
let answers: Answer[] = []
const send: Sender = async (body) => {
  sent.push(JSON.parse(body))
  return answers.length > 1 ? answers.shift() : answers[0]
}
/** Queues an ascent with the test entry, under a fresh device id. */
const log = (notes: string) =>
  enqueue(db, 'ascents.create', ascentEntry, { notes, uuid: crypto.randomUUID() }, 'account')
const upload = () => createUploader({ entries: {}, send })(db)
const outcomes = (...ids: string[]) =>
  Promise.all(
    ids.map((id) =>
      db.getOptional<Outcome & { id: string }>(
        'select id, status, data, message, field from write_outcomes where id = ?',
        [id],
      ),
    ),
  )
const queued = async () => (await db.getAll('select 1 from ps_crud')).length

beforeEach(() => {
  sent = []
  answers = [{ json: { data: { id: 7 } }, ok: true, status: 200 }]
})

describe('the count of queued writes', () => {
  it('is one per write, not per upload operation, and none once sent', async () => {
    await log('a')
    expect(await queuedWrites(db)).toBe(1)

    await upload()
    expect(await queuedWrites(db)).toBe(0)
  })
})

describe('the inbox marks', () => {
  const notification = (nid: number, createdAt: string) =>
    db.execute(`insert into notifications (id, nid, created_at, source_type) values (?, ?, ?, 'mention')`, [
      String(nid),
      nid,
      createdAt,
    ])

  it('read a queued markRead back through the inbox and the count as read up to its time only', async () => {
    await notification(1, '2026-10-02T10:00:00.123456Z')
    await notification(2, '2026-10-02T10:00:05Z')
    await enqueue(db, 'notifications.markRead', markReadQueue, { upTo: Date.UTC(2026, 9, 2, 10, 0, 0, 123) }, 'account')

    const inbox = (await db.getAll<{ row: string }>(INBOX_SQL)).map((row) =>
      toNotification(cardRow(NOTIFICATION_ROW, JSON.parse(row.row)) as NotificationRow, []),
    )
    expect(inbox.map((item) => [item.id, item.readAt == null])).toEqual([
      [2, true],
      [1, false],
    ])
    expect(await db.getAll(UNREAD_SQL, [100])).toEqual([{ nid: 2 }])
  })

  it('are left out of what the sign-out prompt counts, never out of what the drain waits on', async () => {
    await enqueue(db, 'notifications.markRead', markReadQueue, { upTo: 1 }, 'account')
    await enqueue(db, 'notifications.markFeedSeen', markFeedSeenQueue, { seenAt: 1 }, 'account')
    await log('a')

    expect([await queuedChanges(db, READ_STATE), await queuedWrites(db)]).toEqual([1, 3])
  })
})

describe('uploading', () => {
  it('sends only the intent, under its write id, and keeps the answer', async () => {
    const args = { notes: 'sent', uuid: crypto.randomUUID() }
    const id = await enqueue(db, 'ascents.create', ascentEntry, args, 'account')

    await upload()

    expect(sent).toEqual([{ args, id, name: 'ascents.create' }])
    expect(await outcomes(id)).toEqual([
      { data: JSON.stringify({ id: 7 }), field: null, id, message: null, status: 'applied' },
    ])
    expect(await queued()).toBe(0)
  })

  it.each([400, 403, 409])('keeps a %i refusal with its message and field, and goes on', async (status) => {
    answers = [
      { json: { field: 'name', message: '{"message":"routes_notFound"}' }, ok: false, status },
      { json: { data: { id: 8 } }, ok: true, status: 200 },
    ]
    const refused = await log('a')
    const next = await log('b')

    await upload()

    expect(sent.map((body) => body.id)).toEqual([refused, next])
    expect(await outcomes(refused, next)).toEqual([
      { data: null, field: 'name', id: refused, message: '{"message":"routes_notFound"}', status: 'refused' },
      { data: JSON.stringify({ id: 8 }), field: null, id: next, message: null, status: 'applied' },
    ])
    expect(await queued()).toBe(0)
  })

  it.each([
    ['no answer', undefined],
    ['a gateway error', { ok: false, status: 502 }],
    ['an unavailable server', { ok: false, status: 503 }],
    ['a gateway timeout', { ok: false, status: 504 }],
    ['a rate limit', { ok: false, status: 429 }],
    ['a token that could not be renewed', { ok: false, status: 401 }],
    ['an app too old for the server', { json: { error: { code: 'app_update_required' } }, ok: false, status: 400 }],
  ])('holds the queue on %s, and sends nothing behind it', async (_, answer) => {
    answers = [answer]
    const held = await log('a')
    const behind = await log('b')

    await expect(upload()).rejects.toThrow()

    expect(sent.map((body) => body.id)).toEqual([held])
    expect(await outcomes(held, behind)).toEqual([null, null])
    expect(await queued()).toBe(4)
  })

  it('takes a write the server failed on in three uploads in a row as refused, and goes on', async () => {
    const failed = { ok: false, status: 500 }
    answers = [failed, failed, failed, { json: { data: { id: 9 } }, ok: true, status: 200 }]
    const broken = await log('a')
    const next = await log('b')
    const uploader = createUploader({ entries: {}, send })

    await expect(uploader(db)).rejects.toThrow()
    await expect(uploader(db)).rejects.toThrow()
    await uploader(db)

    expect(sent.map((body) => body.id)).toEqual([broken, broken, broken, next])
    expect((await outcomes(broken, next)).map((row) => [row?.status, row?.message])).toEqual([
      ['refused', JSON.stringify({ message: 'error_server_title' })],
      ['applied', null],
    ])
  })
})

describe('a build the server says is too old', () => {
  const outdated = { json: { error: { code: 'app_update_required', minVersion: '2.0.0' } }, ok: false, status: 400 }
  const applied = { json: { data: { id: 10 } }, ok: true, status: 200 }

  it('asks for the update with the version the server requires', async () => {
    answers = [outdated]
    const update = vi.fn()
    await log('a')

    await expect(createUploader({ entries: {}, outdated: update, send })(db)).rejects.toThrow()

    expect(update).toHaveBeenCalledWith('2.0.0')
  })

  it('sends nothing again until resumed, then once, and drains when accepted', async () => {
    answers = [outdated, outdated, applied]
    const uploader = createUploader({ entries: {}, send })
    const held = await log('a')

    await expect(uploader(db)).rejects.toThrow()
    await expect(uploader(db)).rejects.toThrow()
    expect(sent).toHaveLength(1)

    uploader.resume()
    await expect(uploader(db)).rejects.toThrow()
    await expect(uploader(db)).rejects.toThrow()
    expect(sent).toHaveLength(2)

    uploader.resume()
    await uploader(db)
    expect(sent.map((body) => body.id)).toEqual([held, held, held])
    expect(await queued()).toBe(0)
  })
})

describe('waiting for an answer', () => {
  it('resolves once the upload kept one', async () => {
    const id = await log('a')
    const waiting = answerOf(db, id, 5000)

    await upload()

    expect(await waiting).toMatchObject({ data: JSON.stringify({ id: 7 }), status: 'applied' })
  })

  it('sees an answer kept while its first read was on the way', async () => {
    const id = await log('a')
    const first = db.getOptional.bind(db)
    let reads = 0
    const racing = Object.create(db, {
      getOptional: {
        value: async (...args: Parameters<typeof first>) => {
          const found = await first(...args)
          if (reads++ === 0) await upload()
          return found
        },
      },
    })

    expect(await answerOf(racing, id, 1000)).toMatchObject({ status: 'applied' })
  })

  it('gives up after its time with nothing', async () => {
    const id = await log('a')

    expect(await answerOf(db, id, 50)).toBeUndefined()
  })
})

describe('after a write is applied', () => {
  it('calls back once per applied write, never for a refusal', async () => {
    answers = [
      { json: { data: null }, ok: true, status: 200 },
      { json: { message: 'x' }, ok: false, status: 400 },
    ]
    const applied = vi.fn()
    await log('a')
    await log('b')

    await createUploader({ applied, entries: {}, send })(db)

    expect(applied).toHaveBeenCalledTimes(1)
  })

  it('forgets an applied answer nobody read within a minute', async () => {
    const old = await log('a')
    await upload()
    await db.execute('update write_outcomes set created_at = ? where id = ?', [
      new Date(Date.now() - 61_000).toISOString(),
      old,
    ])
    const fresh = await log('b')

    await upload()

    expect(await outcomes(old, fresh)).toMatchObject([null, { status: 'applied' }])
  })
})

describe('the ascent entry', () => {
  const AUTH = '11111111-1111-4111-8111-111111111111'
  const args = { dateTime: '2026-10-01', notes: 'sent it', routeId: '5', type: 'flash', uuid: crypto.randomUUID() }

  beforeEach(async () => {
    await db.execute('insert into users (id, nid, auth_user_fk) values (?, 3, ?)', ['3', AUTH])
    await db.execute('insert into routes (id, nid, region_fk) values (?, 5, 2)', ['5'])
  })

  it('writes a marked ascent under its device id, by the signed-in member, in the route region', async () => {
    await enqueue(db, 'ascents.create', ascentQueue as QueueEntry<typeof args>, args, AUTH)

    const [row] = await db.getAll<Record<string, unknown>>('select * from ascents where id = ?', [args.uuid])
    expect(row).toMatchObject({
      created_by: 3,
      date_time: '2026-10-01',
      notes: 'sent it',
      pending: 1,
      region_fk: 2,
      route_fk: 5,
      type: 'flash',
      uuid: args.uuid,
    })
    expect(row.nid).toBeLessThan(0)
  })

  it('saves again under the same device id after a refusal, while the refused row is still shown', async () => {
    const entry = ascentQueue as QueueEntry<typeof args>
    await enqueue(db, 'ascents.create', entry, args, AUTH)

    await enqueue(db, 'ascents.create', entry, { ...args, notes: 'fixed' }, AUTH)

    const rows = await db.getAll('select notes from ascents where id = ?', [args.uuid])
    expect(rows).toEqual([{ notes: 'fixed' }])
  })

  it('reopens the form while its route is on the device, and not once it is gone', async () => {
    const entry = ascentQueue as QueueEntry<typeof args>
    expect(await entry.reopen(args, db)).toBe('/routes/5/ascents/add')

    await db.execute('delete from routes where id = ?', ['5'])
    expect(await entry.reopen(args, db)).toBeUndefined()
  })
})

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
  const setLocation = blockLocationQueue as QueueEntry<BlockEdit>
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
    await enqueue(db, 'blocks.setLocation', setLocation, { id: 7, lat: 49.1, long: 11.5, was: null }, 'account')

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
      'blocks.setLocation',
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
  type Save = { lines: { path: string; routeFk: number; topType: 'top' | 'topout' }[]; topoId: number; was?: string }
  const entry = topoLinesQueue as QueueEntry<Save>
  const args: Save = {
    lines: [
      { path: 'M0.1,0.9 L0.5,0.1 Z', routeFk: 4, topType: 'topout' },
      { path: 'M0.2,0.9 L0.6,0.1 Z', routeFk: 8, topType: 'top' },
    ],
    topoId: 9,
    was: 'basis',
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
      // A path-less row the editor never shows: a save leaves it, as the server does.
      [61, 6, ''],
    ] as const
    for (const [nid, route, path] of stored) {
      await db.execute(
        `insert into topo_routes (id, nid, path, route_fk, topo_fk, top_type, region_fk) values (?, ?, ?, ?, 9, 'top', 1)`,
        [String(nid), nid, path, route],
      )
    }
  })

  it('redraws, draws under a device id and erases on the device at once, and marks the topo', async () => {
    await enqueue(db, 'topos.saveLines', entry, args, 'account')

    const rows = await lines()
    expect(rows.map(({ path, route_fk, top_type }) => [route_fk, path, top_type])).toEqual([
      [4, 'M0.1,0.9 L0.5,0.1 Z', 'topout'],
      [6, '', 'top'],
      [8, 'M0.2,0.9 L0.6,0.1 Z', 'top'],
    ])
    expect(rows[0].nid).toBe(41)
    expect(rows[2].nid).toBeLessThan(0)
    expect(await db.get('select pending from topos where nid = 9')).toEqual({ pending: 1 })
  })

  it('chains on the topo, and reopens the editor on that photo while it is on the device', async () => {
    expect(entry.subject?.(args)).toBe('topos:9')
    expect(await entry.reopen(args, db)).toBe('/blocks/7/topos/edit?topo=9')

    await db.execute(`delete from topos where id = '9'`)
    expect(await entry.reopen(args, db)).toBeUndefined()
  })
})

describe('answers and transactions out of the ordinary', () => {
  it('keeps a refusal that came without a body, so a text answer from a proxy cannot hold the queue', async () => {
    answers = [
      { ok: false, status: 413 },
      { json: { data: null }, ok: true, status: 200 },
    ]
    const refused = await log('a')
    const next = await log('b')

    await upload()

    expect((await outcomes(refused, next)).map((row) => row?.status)).toEqual(['refused', 'applied'])
  })

  it('completes a transaction that carries no intent without sending anything', async () => {
    await db.execute('insert into ascents (id, notes) values (?, ?)', [crypto.randomUUID(), 'local only'])
    const applied = vi.fn()

    await createUploader({ applied, entries: {}, send })(db)

    expect(sent).toEqual([])
    expect(applied).not.toHaveBeenCalled()
    expect(await queued()).toBe(0)
  })
})

describe('rows created on the device', () => {
  type Comment = { body?: string; commentId?: string; parentId?: string; uuid?: string }
  const quiet = { apply: async () => {}, reopen: async () => undefined }
  const entries: Record<string, QueueEntry<Comment>> = {
    'c.delete': { ...quiet, removes: (args) => args.commentId },
    'c.plain': quiet,
    'c.post': { ...quiet, creates: (args) => args.uuid, refersTo: (args) => args.parentId },
    'c.restore': { ...quiet, restores: (args) => args.commentId },
  }
  const queue = (name: keyof typeof entries, args: Comment) => enqueue(db, name, entries[name], args, 'account')
  const post = (body: string, parentId?: string) => {
    const uuid = crypto.randomUUID()
    return { id: queue('c.post', { body, parentId, uuid }), uuid }
  }
  const uploadAll = () => createUploader({ entries, send })(db)
  /** Posted and deleted before it uploaded, so the upload drops it. */
  const dropped = async (body: string) => {
    const args = { body, uuid: crypto.randomUUID() }
    await queue('c.post', args)
    await queue('c.delete', { commentId: args.uuid })
    await uploadAll()
    return args
  }
  const sentNames = () =>
    sent.map((body) => [body.name, (body.args as Comment).uuid ?? (body.args as Comment).commentId])

  it('never sends a comment written and deleted before it uploaded, nor its delete', async () => {
    const { id, uuid } = post('gone')
    await id
    await queue('c.delete', { commentId: uuid })
    const other = await post('unrelated').id
    const kept = await log('after')

    await uploadAll()

    expect(sent.map((body) => body.id)).toEqual([other, kept])
    expect(await queued()).toBe(0)
  })

  it('sends everything when a reply to the deleted comment waits', async () => {
    const root = post('root')
    await root.id
    await post('reply', root.uuid).id
    await queue('c.delete', { commentId: root.uuid })

    await uploadAll()

    expect(sentNames()).toEqual([
      ['c.post', root.uuid],
      ['c.post', expect.any(String)],
      ['c.delete', root.uuid],
    ])
  })

  it('sends the delete of a comment that already uploaded', async () => {
    const { id, uuid } = post('up')
    await id
    await uploadAll()
    await queue('c.delete', { commentId: uuid })

    await uploadAll()

    expect(sentNames()).toEqual([
      ['c.post', uuid],
      ['c.delete', uuid],
    ])
  })

  it('sends the delete and Undo of an uploaded comment with other writes queued behind each', async () => {
    const { id, uuid } = post('up')
    await id
    await uploadAll()
    await queue('c.delete', { commentId: uuid })
    await queue('c.plain', {})
    await uploadAll()
    await queue('c.restore', { commentId: uuid })
    await queue('c.plain', {})

    await uploadAll()

    expect(sent.map((body) => body.name)).toEqual(['c.post', 'c.delete', 'c.plain', 'c.restore', 'c.plain'])
  })

  it('sends nothing for a dropped comment undone and deleted again before upload', async () => {
    const args = await dropped('twice')
    await queue('c.restore', { commentId: args.uuid })
    await queue('c.delete', { commentId: args.uuid })

    await uploadAll()

    expect(sent).toEqual([])
  })

  it('resends an Undo gone out as its create, and then the delete queued while it waited', async () => {
    answers = [undefined, { json: { data: 1 }, ok: true, status: 200 }]
    const args = await dropped('retried')
    await queue('c.restore', { commentId: args.uuid })
    await expect(uploadAll()).rejects.toThrow()
    await queue('c.delete', { commentId: args.uuid })

    await uploadAll()

    expect(sentNames()).toEqual([
      ['c.post', args.uuid],
      ['c.post', args.uuid],
      ['c.delete', args.uuid],
    ])
  })

  it('refuses a reply with the refused Undo it answers, unsent', async () => {
    answers = [{ json: { message: 'x' }, ok: false, status: 400 }]
    const args = await dropped('refused undo')
    await queue('c.restore', { commentId: args.uuid })
    await post('reply', args.uuid).id

    await uploadAll()

    expect(sentNames()).toEqual([['c.post', args.uuid]])
  })

  it('sends a comment deleted and undone before upload once, without the pair', async () => {
    const { id, uuid } = post('undone')
    await id
    await queue('c.delete', { commentId: uuid })
    await queue('c.restore', { commentId: uuid })

    await uploadAll()

    expect(sentNames()).toEqual([
      ['c.post', uuid],
      ['c.restore', uuid],
    ])
  })

  it('sends both a create tried without an answer and its later delete', async () => {
    answers = [undefined, { json: { data: 1 }, ok: true, status: 200 }]
    const { id, uuid } = post('unanswered')
    await id
    await expect(uploadAll()).rejects.toThrow()
    await queue('c.delete', { commentId: uuid })

    await uploadAll()

    expect(sentNames()).toEqual([
      ['c.post', uuid],
      ['c.post', uuid],
      ['c.delete', uuid],
    ])
  })

  it('keeps a drop across a held write and a reopened database', async () => {
    answers = [
      { ok: false, status: 500 },
      { json: { data: 1 }, ok: true, status: 200 },
    ]
    const { id, uuid } = post('dropped')
    await id
    const held = await log('held')
    await queue('c.delete', { commentId: uuid })
    await expect(uploadAll()).rejects.toThrow()

    await reopen()
    await uploadAll()

    expect(sent.map((body) => body.id)).toEqual([held, held])
    expect(await queued()).toBe(0)
  })

  it('sends one create for an Undo after the drop, a day on, as long as the restore waits', async () => {
    const args = await dropped('back')
    const restore = await queue('c.restore', { commentId: args.uuid })
    await db.execute('update queued_rows set created_at = ?', [new Date(Date.now() - 2 * 86_400_000).toISOString()])

    await uploadAll()

    expect(sent).toEqual([{ args, id: restore, name: 'c.post' }])
  })

  it('skips the delete waiting behind a held write once undone, sending one create', async () => {
    answers = [undefined, { json: { data: 1 }, ok: true, status: 200 }]
    const { id, uuid } = post('waits')
    await id
    const held = await log('held')
    await queue('c.delete', { commentId: uuid })
    await expect(uploadAll()).rejects.toThrow()
    const restore = await queue('c.restore', { commentId: uuid })

    await uploadAll()

    expect(sent.map((body) => [body.id, body.name])).toEqual([
      [held, 'ascents.create'],
      [held, 'ascents.create'],
      [restore, 'c.post'],
    ])
  })

  it('resends an Undo going out as its create as that create, and keeps its refusal with the text', async () => {
    answers = [undefined, { json: { message: 'x' }, ok: false, status: 400 }]
    const args = await dropped('text kept')
    const restore = await queue('c.restore', { commentId: args.uuid })
    await expect(uploadAll()).rejects.toThrow()

    await uploadAll()

    expect(sent).toEqual([
      { args, id: restore, name: 'c.post' },
      { args, id: restore, name: 'c.post' },
    ])
    expect(await db.getAll('select name, args, status from write_outcomes where id = ?', [restore])).toEqual([
      { args: JSON.stringify(args), name: 'c.post', status: 'refused' },
    ])
  })

  describe('a refused create', () => {
    const refusal = { json: { message: 'nope' }, ok: false, status: 400 } as const
    const ok = { json: { data: 1 }, ok: true, status: 200 } as const
    const causes = async () =>
      db.getAll<{ cause: null | string; id: string; status: string }>(
        'select id, status, cause from write_outcomes order by created_at, id',
      )

    it('takes its replies, their replies and their deletes with it, unsent, under one root', async () => {
      answers = [refusal, ok]
      const root = post('root')
      const rootId = await root.id
      const reply = post('reply', root.uuid)
      const replyId = await reply.id
      const deep = await post('deeper', reply.uuid).id
      const remove = await queue('c.delete', { commentId: reply.uuid })
      const unrelated = await log('unrelated')

      await uploadAll()

      expect(sent.map((body) => body.id)).toEqual([rootId, unrelated])
      expect(Object.fromEntries((await causes()).map((row) => [row.id, [row.status, row.cause]]))).toMatchObject({
        [deep]: ['refused', rootId],
        [remove]: ['refused', rootId],
        [replyId]: ['refused', rootId],
        [rootId]: ['refused', null],
      })
    })

    /** A refused root, a write held behind it, then a reply to the root: the pass stops between the two. */
    const heldBetween = async () => {
      answers = [refusal, undefined, ok]
      const root = post('root')
      const rootId = await root.id
      const held = await log('held')
      const reply = await post('reply', root.uuid).id
      await expect(uploadAll()).rejects.toThrow()
      return { held, reply, rootId }
    }

    it('still refuses a dependent after the database reopens', async () => {
      const { held, reply, rootId } = await heldBetween()
      await reopen()

      await uploadAll()

      expect(sent.map((body) => body.id)).toEqual([rootId, held, held])
      expect((await causes()).find((row) => row.id === reply)).toMatchObject({ cause: rootId, status: 'refused' })
    })

    it('refuses a dependent behind a refusal an online form already settled', async () => {
      const { held, reply, rootId } = await heldBetween()
      await db.execute('delete from write_outcomes where id = ?', [rootId])

      await uploadAll()

      expect((await causes()).map((row) => [row.id, row.cause])).toEqual([
        [held, null],
        [reply, rootId],
      ])
    })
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
    answers = [
      { json: { field: 'gradeFk', message: '{"message":"routes_fieldChanged"}' }, ok: false, status: 409 },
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
    const refused = { json: { field: 'gradeFk', message: '{"message":"routes_fieldChanged"}' }, ok: false, status: 409 }
    answers = [refused]
    await edit('routes.update', 4)
    await uploadAll()

    answers = [{ json: { data: null }, ok: true, status: 200 }, refused]
    const otherField = await edit('routes.update', 4)
    const sameField = await edit('routes.update', 4)
    await uploadAll()

    expect(sent.slice(1).map((body) => body.id)).toEqual([otherField, sameField])
    expect((await outcomes(otherField))[0]?.status).toBe('applied')
    expect((await outcomes(sameField))[0]?.status).toBe('refused')
    expect(await cause(sameField)).toBeNull()
  })

  it('sends an edit queued after the refusal, though a write held that pass before the queue emptied', async () => {
    answers = [
      { json: { field: 'gradeFk', message: '{"message":"routes_fieldChanged"}' }, ok: false, status: 409 },
      undefined as unknown as Answer,
    ]
    await edit('routes.update', 4)
    await log('held')
    await expect(uploadAll()).rejects.toThrow()

    answers = [{ json: { data: null }, ok: true, status: 200 }]
    const corrected = await edit('routes.update', 4)
    await uploadAll()

    expect(sent.at(-1)?.id).toBe(corrected)
    expect((await outcomes(corrected))[0]?.status).toBe('applied')
  })

  it('sends the next edit of a route whose earlier edit applied', async () => {
    answers = [{ json: { data: null }, ok: true, status: 200 }]
    const first = await edit('routes.update', 4)
    const second = await edit('routes.update', 4)

    await uploadAll()

    expect(sent.map((body) => body.id)).toEqual([first, second])
  })
})

describe('the comment entries', () => {
  const AUTH = '22222222-2222-4222-8222-222222222222'
  const comment = (id: string) =>
    db.getOptional<Record<string, unknown>>(
      'select body, deleted_at, parent_fk, pending, region_fk, removed_by, user_fk from reactions where id = ?',
      [id],
    )
  const postIt = (args: { body: string; parentId?: number | string; uuid: string }) =>
    enqueue(db, 'reactions.postComment', postCommentQueue, { eventId: 3, ...args }, AUTH)

  beforeEach(async () => {
    await db.execute('insert into users (id, nid, auth_user_fk) values (?, 4, ?)', ['4', AUTH])
    await db.execute(`insert into events (id, nid, region_fk) values ('3', 3, 2)`)
  })

  it('shows a posted comment at once, marked, by the member, in the event region', async () => {
    const uuid = crypto.randomUUID()
    await postIt({ body: '  hello  ', uuid })

    expect(await comment(uuid)).toEqual({
      body: 'hello',
      deleted_at: null,
      parent_fk: null,
      pending: 1,
      region_fk: 2,
      removed_by: null,
      user_fk: 4,
    })
  })

  it('files a reply to a reply under the comment that reply answers, by serial or device id', async () => {
    await db.execute(`insert into reactions (id, nid, parent_fk, type) values ('synced', 10, 9, 'comment')`)
    const root = crypto.randomUUID()
    await postIt({ body: 'root', uuid: root })
    const reply = crypto.randomUUID()
    await postIt({ body: 'reply', parentId: root, uuid: reply })
    const deeper = crypto.randomUUID()
    await postIt({ body: 'deeper', parentId: reply, uuid: deeper })
    const toSynced = crypto.randomUUID()
    await postIt({ body: 'to synced', parentId: 10, uuid: toSynced })

    const rootNid = (await db.get<{ nid: number }>('select nid from reactions where id = ?', [root])).nid
    expect((await comment(reply))?.parent_fk).toBe(rootNid)
    expect((await comment(deeper))?.parent_fk).toBe(rootNid)
    expect((await comment(toSynced))?.parent_fk).toBe(9)
  })

  it('deletes as the author and puts the author back on an Undo, marked until the server answers', async () => {
    await db.execute(
      `insert into reactions (id, uuid, nid, body, type, user_fk) values ('u1', 'u1', 11, '…', 'comment', null)`,
    )
    await enqueue(db, 'reactions.deleteComment', deleteCommentQueue, { commentId: 11 }, AUTH)
    expect(await comment('u1')).toMatchObject({ removed_by: 'author' })
    expect((await comment('u1'))?.deleted_at).not.toBeNull()

    await enqueue(db, 'reactions.restoreComment', restoreCommentQueue, { commentId: 11 }, AUTH)
    expect(await comment('u1')).toMatchObject({ deleted_at: null, pending: 1, removed_by: null, user_fk: 4 })
  })

  it('brings back a comment dropped before upload as it was posted', async () => {
    const uuid = crypto.randomUUID()
    await postIt({ body: 'back again', uuid })
    await enqueue(db, 'reactions.deleteComment', deleteCommentQueue, { commentId: uuid }, AUTH)
    await createUploader({ entries: queueable, send })(db)
    // The checkpoint after the drop takes the never-uploaded row away.
    await db.execute('delete from reactions where id = ?', [uuid])

    await enqueue(db, 'reactions.restoreComment', restoreCommentQueue, { commentId: uuid }, AUTH)

    expect(await comment(uuid)).toMatchObject({ body: 'back again', deleted_at: null, pending: 1, user_fk: 4 })
  })

  it('brings back a dropped comment still shown before the checkpoint, once', async () => {
    const uuid = crypto.randomUUID()
    await postIt({ body: 'still here', uuid })
    await enqueue(db, 'reactions.deleteComment', deleteCommentQueue, { commentId: uuid }, AUTH)
    await createUploader({ entries: queueable, send })(db)

    await enqueue(db, 'reactions.restoreComment', restoreCommentQueue, { commentId: uuid }, AUTH)

    expect(await db.getAll('select body, deleted_at, pending from reactions where id = ?', [uuid])).toEqual([
      { body: 'still here', deleted_at: null, pending: 1 },
    ])
  })

  it('names the rows each intent creates, answers and acts on, by device id only', async () => {
    const uuid = crypto.randomUUID()
    const parent = crypto.randomUUID()
    expect(postCommentQueue.creates?.({ body: 'x', eventId: 3, parentId: parent, uuid })).toBe(uuid)
    expect(postCommentQueue.refersTo?.({ body: 'x', eventId: 3, parentId: parent, uuid })).toBe(parent)
    expect(postCommentQueue.refersTo?.({ body: 'x', eventId: 3, parentId: 10, uuid })).toBeUndefined()
    expect(deleteCommentQueue.removes?.({ commentId: uuid })).toBe(uuid)
    expect(deleteCommentQueue.removes?.({ commentId: 11 })).toBeUndefined()
    expect(restoreCommentQueue.restores?.({ commentId: uuid })).toBe(uuid)
    expect(postCommentQueue.text?.({ body: 'words', eventId: 3, uuid })).toBe('words')
  })

  it('posts a draft sent twice as one row, never under a serial, also in an event the device does not hold', async () => {
    const uuid = crypto.randomUUID()
    await enqueue(db, 'reactions.postComment', postCommentQueue, { body: 'once', eventId: 5, uuid }, AUTH)
    await enqueue(db, 'reactions.postComment', postCommentQueue, { body: 'once', eventId: 5, uuid }, AUTH)

    expect(await db.getAll('select nid < 0 as device, region_fk from reactions where id = ?', [uuid])).toEqual([
      { device: 1, region_fk: null },
    ])
  })

  it('files a reply to a comment the device does not hold under its serial, and ignores an Undo of one', async () => {
    const uuid = crypto.randomUUID()
    await postIt({ body: 'to elsewhere', parentId: 99, uuid })
    await enqueue(db, 'reactions.restoreComment', restoreCommentQueue, { commentId: 98 }, AUTH)

    expect((await comment(uuid))?.parent_fk).toBe(99)
    expect(await db.getAll('select 1 from reactions where nid = 98')).toEqual([])
  })

  it('reopens the event page while the event is on the device', async () => {
    const args = { body: 'x', eventId: 3, uuid: crypto.randomUUID() }
    expect(await postCommentQueue.reopen(args, db)).toBe('/events/3')
    expect(await postCommentQueue.reopen({ ...args, eventId: 5 }, db)).toBeUndefined()
  })
})

describe('the queued intents', () => {
  it('read back as queued, so a PowerSync upgrade reshaping its upload rows fails here', async () => {
    const args = { notes: 'shape', uuid: crypto.randomUUID() }
    const id = await enqueue(db, 'ascents.create', ascentEntry, args, 'account')

    expect(await queuedIntents(db)).toEqual([{ args: JSON.stringify(args), id, name: 'ascents.create' }])
  })
})

describe('a queued emoji, as its card shows it', () => {
  const chips = async (eventId: number) => {
    const [row] = await db.getAll<{ card: string }>(EVENTS_BY_ID_SQL, [JSON.stringify([eventId])])
    return row == null ? undefined : toEventRow(row.card).reactions?.map((reaction) => [reaction.body, reaction.userFk])
  }
  const tap = (eventId: number, emoji: string, on: boolean) =>
    enqueue(db, 'reactions.toggle', reactionQueue, { emoji, eventId, on, userId: 7 }, 'reader-auth')

  beforeEach(async () => {
    await db.execute(`insert into users (id, nid, auth_user_fk, username) values ('7', 7, 'reader-auth', 'ada')`)
    await db.execute(
      `insert into events (id, nid, region_fk, verb, created_at, feed_recent) values ('3', 3, 1, 'create', '2026-01-01T00:00:00.000Z', 1)`,
    )
  })

  it('shows the tap at once, clears it on off, and shows it again on a re-tap', async () => {
    await tap(3, '🔥', true)
    expect(await chips(3)).toEqual([['🔥', 7]])
    await tap(3, '🔥', false)
    expect(await chips(3)).toEqual([])
    await tap(3, '🔥', true)
    expect(await chips(3)).toEqual([['🔥', 7]])
    await tap(3, '💪', true)
    expect(await chips(3)).toEqual([['💪', 7]])
  })

  it('writes nothing for an event the device does not hold', async () => {
    await tap(4, '🔥', true)
    expect(await db.getAll('select id from reactions')).toEqual([])
  })
})
