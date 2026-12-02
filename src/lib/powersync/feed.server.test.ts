/**
 * The feed on the device against the server's `listEvents`: real writes on the throwaway DB, what the member's
 * device would hold (`SyncedWorld`, PowerSync's own rules engine) loaded into a Node PowerSync database, and the
 * `sql.ts` event statements run there, both answers mapped through `toEvent`.
 */
import { createThrowawayUser, dropThrowawayUser, reachable, sql, type SeedUser } from '$lib/db/testDb'
import { toEvent, type EventListItem } from '$lib/entities/event/mapper'
import { seedEventRegion, zero } from '$lib/entities/event/testContext'
import { getUserPermissions } from '$lib/hooks/auth.server'
import { queries } from '$lib/zero/queries'
import { PowerSyncDatabase } from '@powersync/node'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { syncedTables, SyncedWorld, type Held } from './evaluate.server'
import { toEventRow, windowAnswer, windowParameters, type WindowRow } from './eventRows'
import { appSchema } from './schema'
import * as statements from './sql'
import { ascentEvents, dropCrags, newCrag, settle, type Crag } from './syncFlags.fixture'

type Args = Parameters<typeof queries.listEvents>[0]
type Region = NonNullable<Awaited<ReturnType<typeof seedEventRegion>>>

const CRAG = '__feed_device_crag__'

let dir: string
let db: PowerSyncDatabase
let region: Region
let reactor: SeedUser

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'grnyte-feed-'))
  db = new PowerSyncDatabase({
    database: { dbFilename: 'feed.sqlite', dbLocation: dir, implementation: { type: 'node:sqlite' } },
    schema: appSchema,
  })
  await db.waitForReady()
  if (!reachable) return
  await dropCrags([CRAG])
  region = (await seedEventRegion('feed_device'))!
  reactor = await createThrowawayUser('feed_reactor')
  await sql`
    insert into public.region_members (region_fk, role, is_active, auth_user_fk, user_fk)
    values (${region.regionId}, 'region_user', true, ${reactor.authId}, ${reactor.userId})`
  // An emoji on the route's event, and a person's event, so every object type draws a card.
  await sql`
    insert into public.reactions (event_fk, region_fk, user_fk, auth_user_fk, type, body)
    select id, region_fk, ${reactor.userId}, ${reactor.authId}, 'emoji', '🔥' from public.events
    where region_fk = ${region.regionId} and route_fk = ${region.routeId}`
  await sql`
    insert into public.events (region_fk, actor_fk, verb, subject_fk, created_at)
    values (${region.regionId}, ${reactor.userId}, 'join', ${reactor.userId}, now() - interval '30 seconds')`
  await settle([region.regionId])
}, 120_000)

afterAll(async () => {
  await db?.close()
  rmSync(dir, { force: true, recursive: true })
  if (reachable) {
    await dropCrags([CRAG])
    await sql`delete from public.reactions where region_fk = ${region.regionId}`
    await sql`delete from public.region_members where user_fk = ${reactor.userId}`
    await region.drop()
    await dropThrowawayUser(reactor)
  }
  await sql.end()
}, 120_000)

/** Loads what `authId` would hold now into the device database, replacing what it held. */
async function syncDevice(authId: string): Promise<void> {
  const world = new SyncedWorld()
  for (const table of syncedTables) world.add(table, await sql`select * from ${sql('public.' + table)}`)
  const held = new Map<string, Held>()
  for (const row of await world.holdings(authId)) held.set(`${row.table}:${String(row.data.id)}`, row)
  const columns = new Map<string, string[]>()
  for (const table of syncedTables) await db.execute(`delete from "${table}"`)
  for (const { data, table } of held.values()) {
    if (!columns.has(table)) {
      columns.set(
        table,
        (await db.getAll<{ name: string }>(`pragma table_info("${table}")`)).map((c) => c.name),
      )
    }
    const keys = Object.keys(data).filter((key) => columns.get(table)!.includes(key))
    await db.execute(
      `insert into "${table}" (${keys.map((key) => `"${key}"`).join(', ')}) values (${keys.map(() => '?').join(', ')})`,
      // PowerSync keys every row by text.
      keys.map((key) => (key === 'id' ? String(data[key]) : (data[key] as null | number | string))),
    )
  }
}

// `true`: `syncDevice` syncs every stream, members included, so a missing user row is never coming.
const cards = (rows: { card: null | string }[]): EventListItem[] =>
  rows.flatMap((row) => (row.card == null ? [] : [toEvent(toEventRow(row.card), [], true)]))

// `files.created_at` keeps microseconds, which every PowerSync file read cuts to ms (`rows.ts`, `ms`): not this change's.
const toMs = (item: EventListItem): EventListItem =>
  item.entity?.files == null
    ? item
    : {
        ...item,
        entity: { ...item.entity, files: item.entity.files.map((f) => ({ ...f, createdAt: Math.floor(f.createdAt) })) },
      }

/** The ids of the seeded events about the soft-deleted route, which the device draws as a tombstone. */
async function aboutDeleted(): Promise<Set<number>> {
  const rows = await sql<{ id: number }[]>`
    select e.id from public.events e join public.routes r on r.id = e.route_fk
    where e.region_fk = ${region.regionId} and r.deleted_at is not null`
  return new Set(rows.map((row) => row.id))
}

async function device(args: Args): Promise<{ complete: boolean; items: EventListItem[] }> {
  const { cards: found, complete } = windowAnswer(await deviceWindow(args), args.limit ?? 50, args.after)
  return { complete, items: cards(found.map((card) => ({ card }))) }
}

/** The window statement as the twin binds it, the horizon on every row. */
async function deviceWindow(args: Args): Promise<WindowRow[]> {
  return db.getAll<WindowRow>(statements.EVENT_WINDOW_SQL, windowParameters({ ...args, limit: args.limit ?? 50 }))
}

async function server(args: Args, authId = region.ctx.authUserId): Promise<EventListItem[]> {
  const ctx = { authUserId: authId, pageState: await getUserPermissions(authId) }
  const rows = (await zero.run(queries.listEvents.fn({ args, ctx }) as never)) as Parameters<typeof toEvent>[0][]
  return rows.map((row) => toMs(toEvent(row, [])))
}

describe.skipIf(!reachable)('the feed window on the device', () => {
  beforeAll(() => syncDevice(region.ctx.authUserId))

  it('draws the first page as the server does, cards and order', async () => {
    const gone = await aboutDeleted()
    const live = (items: EventListItem[]) => items.filter((item) => !gone.has(item.id))
    const ours = await device({ limit: 50, regionFk: region.regionId })
    expect(ours.complete).toBe(true)
    expect(live(ours.items)).toEqual(live(await server({ limit: 50, regionFk: region.regionId })))
    expect(ours.items.map((item) => item.id)).toEqual(
      (await server({ limit: 50, regionFk: region.regionId })).map((item) => item.id),
    )
  })

  it('draws one card of every object type, emoji included, as the server does', async () => {
    const gone = await aboutDeleted()
    const types = new Set((await device({ limit: 50, regionFk: region.regionId })).items.map((item) => item.objectType))
    expect([...types].sort()).toEqual(['area', 'ascent', 'block', 'file', 'route', 'user'])
    const byId = new Map((await server({ limit: 50, regionFk: region.regionId })).map((item) => [item.id, item]))
    for (const item of (await device({ limit: 50, regionFk: region.regionId })).items) {
      if (!gone.has(item.id)) expect([item.objectType, item]).toEqual([item.objectType, byId.get(item.id)])
    }
    expect(
      (await device({ limit: 50, regionFk: region.regionId })).items.some((item) => item.reactions.length === 1),
    ).toBe(true)
  })

  it('narrows by category, region and cursor as the server does', async () => {
    const ids = async (items: Promise<EventListItem[] | { items: EventListItem[] }>) => {
      const answer = await items
      return (Array.isArray(answer) ? answer : answer.items).map((item) => item.id)
    }
    const [newest, second] = await server({ limit: 50, regionFk: region.regionId })
    const cursor = (item: EventListItem) => ({ createdAt: item.createdAt, id: item.id })
    for (const args of [
      { category: 'ascent' as const, limit: 50, regionFk: region.regionId },
      { category: 'update' as const, limit: 50, regionFk: region.regionId },
      { limit: 50, regionFk: region.regionId },
      { limit: 50, regionFk: -1 },
      { limit: 50, regionFk: region.regionId, upTo: cursor(second!) },
      { after: cursor(second!), limit: 50, regionFk: region.regionId },
      { after: cursor(newest!), limit: 50, regionFk: region.regionId },
      { limit: 2, regionFk: region.regionId },
    ]) {
      expect([args, await ids(device(args))]).toEqual([args, await ids(server(args))])
    }
  })

  it('names a deleted subject as gone and draws no route under an ascent on a deleted route', async () => {
    const [gone] = await aboutDeleted()
    const ours = (await device({ limit: 50, regionFk: region.regionId })).items.find((item) => item.id === gone)!
    const theirs = (await server({ limit: 50, regionFk: region.regionId })).find((item) => item.id === gone)!
    expect([ours.entity, theirs.entity?.name]).toEqual([undefined, 'Gone'])

    const [{ id: routeGone }] = await sql<{ id: number }[]>`
      select id from public.routes where region_fk = ${region.regionId} and deleted_at is not null`
    const [{ id: ascentId }] = await sql<{ id: number }[]>`
      insert into public.ascents (region_fk, created_by, type, route_fk)
      values (${region.regionId}, ${region.memberId}, 'flash', ${routeGone}) returning id`
    const [{ id: eventId }] = await sql<{ id: number }[]>`
      insert into public.events (region_fk, actor_fk, verb, ascent_fk) values (${region.regionId}, ${region.memberId}, 'add', ${ascentId})
      returning id`
    try {
      await syncDevice(region.ctx.authUserId)
      const climbed = (await device({ limit: 50, regionFk: region.regionId })).items.find(
        (item) => item.id === eventId,
      )!
      expect([climbed.entity?.row, climbed.entity?.name]).toEqual(['none', ''])
    } finally {
      await sql`delete from public.events where id = ${eventId}`
      await sql`delete from public.ascents where id = ${ascentId}`
      await syncDevice(region.ctx.authUserId)
    }
  })
})

const LATEST = {
  area: statements.EVENT_LATEST_AREA_SQL,
  block: statements.EVENT_LATEST_BLOCK_SQL,
  route: statements.EVENT_LATEST_ROUTE_SQL,
}

/** The "last edited" event on the device and on the server, as ids. */
async function newest(type: keyof typeof LATEST, id: number): Promise<[number | undefined, number | undefined]> {
  const [ours] = cards(await db.getAll<{ card: null | string }>(LATEST[type], [id]))
  const [theirs] = await server({ limit: 1, scope: { id, type } })
  return [ours?.id, theirs?.id]
}

describe.skipIf(!reachable)('the last edited line and the event page on the device', () => {
  let reorder: number

  beforeAll(async () => {
    // A reorder: the area's event, naming the block through its changes, newer than the block's own event.
    const blocks = await sql<{ id: number }[]>`select id from public.blocks where region_fk = ${region.regionId}`
    ;[{ id: reorder }] = await sql<{ id: number }[]>`
      insert into public.events (region_fk, area_fk, actor_fk, verb, created_at)
      values (${region.regionId}, ${region.areaId}, ${region.memberId}, 'update', now() - interval '10 seconds') returning id`
    await sql`
      insert into public.changes (region_fk, event_fk, column_name, old_value, new_value, block_fk)
      values (${region.regionId}, ${reorder}, 'order', '0', '1', ${blocks[0]!.id})`
    await settle([region.regionId])
    await syncDevice(region.ctx.authUserId)
  })

  afterAll(() => sql`delete from public.events where id = ${reorder}`)

  it('names the newest event of an area, a block and a route as the server log lists it first', async () => {
    const [{ id: blockId }] = await sql<
      { id: number }[]
    >`select id from public.blocks where region_fk = ${region.regionId}`
    for (const [type, id] of [
      ['area', region.areaId],
      ['block', blockId!],
      ['route', region.routeId],
    ] as const) {
      const [ours, theirs] = await newest(type, id)
      expect([type, ours]).toEqual([type, theirs])
      expect(ours).toBeDefined()
    }
    expect((await newest('block', blockId!))[0]).toBe(reorder)
  })

  it('names the next newest once the newest is deleted', async () => {
    const [{ id: gone }] = await sql<{ id: number }[]>`
      insert into public.events (region_fk, route_fk, actor_fk, verb) values (${region.regionId}, ${region.routeId}, ${region.memberId}, 'update')
      returning id`
    await settle([region.regionId])
    await syncDevice(region.ctx.authUserId)
    expect(await newest('route', region.routeId)).toEqual([gone, gone])
    await sql`delete from public.events where id = ${gone}`
    await settle([region.regionId])
    await syncDevice(region.ctx.authUserId)
    const [ours, theirs] = await newest('route', region.routeId)
    expect([ours === gone, ours]).toEqual([false, theirs])
  })

  it('opens an event in the window from the device with its emoji, and says which it holds only as newest', async () => {
    const [route] = await server({ limit: 1, scope: { id: region.routeId, type: 'route' } })
    const byId = await db.getAll<{ card: string; feed_recent: number }>(statements.EVENTS_BY_ID_SQL, [
      JSON.stringify([route!.id, -1]),
    ])
    expect(byId.map((row) => row.feed_recent)).toEqual([1])
    expect(cards(byId)).toEqual(await server({ ids: [route!.id], limit: 1 }))
  })
})

/** A crag whose ascent and update windows are both full: 101 events each, newest last, settled. */
async function fullCrag(): Promise<Crag> {
  const c = await newCrag(CRAG, { authId: region.ctx.authUserId, userId: region.memberId } as SeedUser)
  await ascentEvents(c, { userId: region.memberId } as SeedUser, 101, { endsAgo: 300 })
  await sql`
    insert into public.events (region_fk, route_fk, actor_fk, verb, created_at)
    select ${c.region}, ${c.route}, ${region.memberId}, 'update', now() - make_interval(secs => 200 - g)
    from generate_series(1, 101) g`
  await settle([c.region])
  return c
}

describe.skipIf(!reachable)('the horizon', () => {
  let crag: Crag

  beforeAll(async () => {
    crag = await fullCrag()
    await syncDevice(region.ctx.authUserId)
  }, 120_000)

  it('answers exactly down to the horizon and says when it cannot go further', async () => {
    const ids = (items: EventListItem[]) => items.map((item) => item.id)
    for (const category of ['ascent', 'update'] as const) {
      const args = { category, limit: 100, regionFk: crag.region }
      const ours = await device(args)
      expect([category, ours.complete, ids(ours.items)]).toEqual([category, true, ids(await server(args))])
      expect((await device({ ...args, limit: 101 })).complete).toBe(false)
    }
    // Merged: the update window's 100th is newer than the ascent window's, so the merged list stops there.
    const merged = await device({ limit: 150, regionFk: crag.region })
    expect(merged.complete).toBe(false)
    expect(ids(merged.items)).toEqual(ids(await server({ limit: merged.items.length, regionFk: crag.region })))
  })

  it('answers the rows newer than a cursor at or above the horizon itself, however few', async () => {
    const [newest, second] = await server({ limit: 2, regionFk: crag.region })
    const after = { createdAt: second!.createdAt, id: second!.id }
    const ours = await device({ after, limit: 50, regionFk: crag.region })
    expect([ours.complete, ours.items.map((item) => item.id)]).toEqual([true, [newest!.id]])
  })

  it('never shows an event held only as some entity newest', async () => {
    // A bulk import's tail: never feed-visible, yet the newest event naming this block, so held through `latest`.
    const [{ id: lone }] = await sql<{ id: number }[]>`
      insert into public.events (region_fk, block_fk, actor_fk, verb, batch)
      values (${crag.region}, ${crag.block}, ${region.memberId}, 'update', '__feed_tail__') returning id`
    try {
      await settle([crag.region])
      await syncDevice(region.ctx.authUserId)
      const [heldLatest] = await db.getAll<{ latest: number }>('select latest from events where nid = ?', [lone])
      expect(heldLatest?.latest).toBe(1)
      const all = await deviceWindow({ limit: 1000 })
      expect(all.some((row) => row.card != null && toEventRow(row.card).id === lone)).toBe(false)
      // Its page: held, but not in the window, so the device does not answer it (its emoji are not here).
      const [byId] = await db.getAll<{ feed_recent: number }>(statements.EVENTS_BY_ID_SQL, [JSON.stringify([lone])])
      expect(byId?.feed_recent).toBe(0)
      // Yet it is the block's "last edited" line, as the server's log lists it first.
      expect(await newest('block', crag.block)).toEqual([lone, lone])
    } finally {
      await sql`delete from public.events where id = ${lone}`
      await settle([crag.region])
      await syncDevice(region.ctx.authUserId)
    }
  })
})

describe.skipIf(!reachable)('an event whose actor left the region, on the device', () => {
  it('credits "Someone" with no profile, though the server still names them', async () => {
    const leaver = await createThrowawayUser('feed_leaver')
    await sql`
      insert into public.region_members (region_fk, role, is_active, auth_user_fk, user_fk)
      values (${region.regionId}, 'region_user', true, ${leaver.authId}, ${leaver.userId})`
    const [{ id }] = await sql<{ id: number }[]>`
      insert into public.events (region_fk, actor_fk, verb, subject_fk) values (${region.regionId}, ${leaver.userId}, 'join', ${leaver.userId})
      returning id`
    try {
      await settle([region.regionId])
      await syncDevice(region.ctx.authUserId)
      const named = (await device({ limit: 50, regionFk: region.regionId })).items.find((item) => item.id === id)
      expect(named?.actor).toEqual({ id: leaver.userId, name: expect.stringMatching(/./) })

      // As `members.server.ts` leaves: the membership row goes, so the users row stops syncing.
      await sql`delete from public.region_members where user_fk = ${leaver.userId}`
      await settle([region.regionId])
      await syncDevice(region.ctx.authUserId)
      const gone = (await device({ limit: 50, regionFk: region.regionId })).items.find((item) => item.id === id)
      expect(gone?.actor).toEqual({ id: null, name: 'Someone' })
    } finally {
      await sql`delete from public.events where id = ${id}`
      await sql`delete from public.region_members where user_fk = ${leaver.userId}`
      await dropThrowawayUser(leaver)
      await syncDevice(region.ctx.authUserId)
    }
  })
})
