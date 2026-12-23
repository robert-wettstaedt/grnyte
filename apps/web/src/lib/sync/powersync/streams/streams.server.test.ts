import { zero } from '$lib/entities/feed/event/emit/testContext'
import { writeCommentDelete } from '$lib/entities/feed/reaction/write/edit.server'
import { ERASED_COMMENT } from '$lib/entities/membership/user/account/delete.server'
import { db } from '$lib/infra/db/connection/db.server'
/**
 * The tenancy boundary of synced reads: `deployment/powersync/sync-config.yaml`, evaluated by PowerSync's own
 * sync-rules engine the way the service does (parameter rows build the lookup index, the token picks the buckets,
 * every data row is routed into buckets), against real rows in the test database. RLS never sees this path.
 *
 * Two fixture regions with one member each: `user@` in A, a throwaway account in B. Skipped without DATABASE_URL.
 */
import {
  createThrowawayUser,
  dropThrowawayUser,
  reachable,
  seedTwoRegions,
  seedUsers,
  sql,
  type SeedUser,
} from '$lib/infra/db/connection/testDb'
import { reactions } from '$lib/infra/db/schema/schema'
import { getUserPermissions } from '$lib/infra/hooks/auth.server'
import { queries } from '$lib/sync/zero/query/queries'
import { OUTLIVES_MEMBERSHIP, QUEUE_ONLY } from '@grnyte/shared/push/sourceType'
import type { RequestedStream } from '@powersync/service-sync-rules'
import { eq } from 'drizzle-orm'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { SYNC_CONFIG_PATH, syncedTables, SyncedWorld, type Held } from './evaluate.server'
import {
  ascentEvents,
  dropSeededRegions,
  holdOpen,
  seedFeedRegion,
  settle,
  type SeededRegion,
} from './syncFlags.fixture'

const REGION_A = '__streams_a__'
const REGION_B = '__streams_b__'
const REGION_NAME = '__streams_region__'
/** No auth user has this id. */
const NOBODY = '00000000-0000-0000-0000-000000000000'

/** Every table a region stream reads, by the column that ties it to a region. */
const REGION_TABLES = [
  'areas',
  'ascents',
  'blocks',
  'bunny_streams',
  'changes',
  'content_reports',
  'events',
  'favorites',
  'files',
  'first_ascensionists',
  'forecast_links',
  'forecast_records',
  'geolocations',
  'notifications',
  'reactions',
  'region_counters',
  'region_members',
  'routes',
  'routes_to_first_ascensionists',
  'routes_to_tags',
  'topo_routes',
  'topos',
] as const
const GLOBAL_TABLES = [
  'app_versions',
  'grades',
  'regions',
  'role_permissions',
  'user_counters',
  'user_roles',
  'user_settings',
  'users',
] as const

let world = new SyncedWorld()
let users = {} as Record<'insider' | 'outsider', SeedUser>
let regionA = 0
let regionB = 0
const seededRegions: SeededRegion[] = []
/** Region A's thread: an event with a root emoji, a removed root comment and its live reply. */
interface Thread {
  emoji: number
  event: number
  reply: number
  root: number
}
let threadA = {} as Thread

const holdings = (authId: string, streams?: Record<string, RequestedStream[]>) => world.holdings(authId, streams)

/** Which fixture regions a set of rows touches, per table. */
function regionsByTable(rows: Held[]): Record<string, number[]> {
  const out: Record<string, Set<number>> = {}
  for (const { data, table } of rows) {
    const regionFk = Number(table === 'regions' ? data.id : data.region_fk)
    if (regionFk === regionA || regionFk === regionB) (out[table] ??= new Set()).add(regionFk)
  }
  return Object.fromEntries(Object.entries(out).map(([table, set]) => [table, [...set].sort()]))
}

async function removeFixtures() {
  await dropSeededRegions([REGION_NAME])
  const regions = sql`(select id from public.regions where name = any(${[REGION_A, REGION_B]}))`
  for (const table of [
    'notifications',
    'reactions',
    'changes',
    'events',
    'content_reports',
    'bunny_streams',
    'favorites',
    'forecast_links',
    'forecast_records',
    'ascents',
    'topo_routes',
    'routes_to_tags',
    'routes_to_first_ascensionists',
    'topos',
    'files',
    'geolocations',
    'routes',
    'first_ascensionists',
    'blocks',
    'areas',
    'region_members',
  ]) {
    await sql`delete from ${sql('public.' + table)} where region_fk in ${regions}`
  }
  await sql`delete from public.regions where name = any(${[REGION_A, REGION_B]})`
}

/** Reads the fixture world and runs it through the engine, as replication would after every change. */
async function replicate() {
  world = new SyncedWorld()
  const regions = [regionA, regionB, ...seededRegions.map((seeded) => seeded.region)]
  for (const table of [...REGION_TABLES, ...GLOBAL_TABLES]) {
    // Parameter tables are read whole: a membership elsewhere must not leak in through a missing lookup row.
    const whole = table === 'region_members' || !(REGION_TABLES as readonly string[]).includes(table)
    world.add(
      table,
      whole
        ? await sql`select * from ${sql('public.' + table)}`
        : await sql`select * from ${sql('public.' + table)} where region_fk = any(${regions})`,
    )
  }
}

/** One row in every region table, so a stream that ignores membership has something to leak. */
async function seedRegionContent(regionFk: number, member: SeedUser): Promise<Thread> {
  const [{ id: areaFk }] = await sql<{ id: number }[]>`
    insert into public.areas (name, region_fk, created_by) values ('__streams_area__', ${regionFk}, ${member.userId})
    returning id`
  const [{ id: blockFk }] = await sql<{ id: number }[]>`
    insert into public.blocks (name, "order", area_fk, region_fk, created_by)
    values ('__streams_block__', 0, ${areaFk}, ${regionFk}, ${member.userId}) returning id`
  const [{ id: routeFk }] = await sql<{ id: number }[]>`
    insert into public.routes (name, block_fk, region_fk, created_by)
    values ('__streams_route__', ${blockFk}, ${regionFk}, ${member.userId}) returning id`
  const fileId = crypto.randomUUID()
  await sql`insert into public.files (id, path, region_fk, created_by) values (${fileId}, '/__streams__', ${regionFk}, ${member.userId})`
  await sql`insert into public.bunny_streams (id, region_fk, file_fk) values (${crypto.randomUUID()}, ${regionFk}, ${fileId})`
  const [{ id: topoFk }] = await sql<{ id: number }[]>`
    insert into public.topos (block_fk, file_fk, region_fk) values (${blockFk}, ${fileId}, ${regionFk}) returning id`
  await sql`insert into public.topo_routes (region_fk, topo_fk, route_fk, top_type) values (${regionFk}, ${topoFk}, ${routeFk}, 'top')`
  const [{ id: faFk }] = await sql<{ id: number }[]>`
    insert into public.first_ascensionists (name, region_fk) values ('__streams_fa__', ${regionFk}) returning id`
  await sql`
    insert into public.routes_to_first_ascensionists (region_fk, route_fk, first_ascensionist_fk)
    values (${regionFk}, ${routeFk}, ${faFk})`
  await sql`insert into public.routes_to_tags (region_fk, route_fk, tag_fk) values (${regionFk}, ${routeFk}, '__streams__')`
  await sql`insert into public.geolocations (lat, long, block_fk, region_fk) values (0, 0, ${blockFk}, ${regionFk})`
  await sql`
    insert into public.ascents (region_fk, created_by, route_fk, type) values (${regionFk}, ${member.userId}, ${routeFk}, 'flash')`
  await sql`
    insert into public.favorites (region_fk, auth_user_fk, user_fk, block_fk)
    values (${regionFk}, ${member.authId}, ${member.userId}, ${blockFk})`
  await sql`
    insert into public.forecast_links (region_fk, block_fk, crag_id, recheck_after, fixture)
    values (${regionFk}, ${blockFk}, 1, now(), true)`
  await sql`
    insert into public.forecast_records (region_fk, crag_id, crag_name, date, resolution, refresh_after, fixture)
    values (${regionFk}, 1, '__streams_crag__', '2126-12-21', 'hourly', now(), true)`
  await newReport(regionFk, member)
  // An edit with its change and a root emoji, under which a thread's root was removed while it has a live reply.
  const [{ id: eventFk }] = await sql<{ id: number }[]>`
    insert into public.events (region_fk, area_fk, actor_fk, verb) values (${regionFk}, ${areaFk}, ${member.userId}, 'update')
    returning id`
  await sql`
    insert into public.changes (region_fk, event_fk, column_name, old_value, new_value)
    values (${regionFk}, ${eventFk}, 'name', 'a', 'b')`
  const emoji = await newReaction(regionFk, eventFk, member, { body: '👍', type: 'emoji' })
  const rootFk = await newReaction(regionFk, eventFk, member, { body: 'root', type: 'comment' })
  const reply = await newReaction(regionFk, eventFk, member, { body: 'reply', parentFk: rootFk, type: 'comment' })
  // Withdrawn: it keeps its author, so it must never sync.
  await sql`
    insert into public.reactions (region_fk, event_fk, type, body, auth_user_fk, user_fk, deleted_at)
    values (${regionFk}, ${eventFk}, 'emoji', '🔥', ${member.authId}, ${member.userId}, now())`
  // Another event's comment, which a thread asking for the first must not carry.
  const [{ id: otherEvent }] = await sql<{ id: number }[]>`
    insert into public.events (region_fk, block_fk, actor_fk, verb) values (${regionFk}, ${blockFk}, ${member.userId}, 'update')
    returning id`
  await newReaction(regionFk, otherEvent, member, { body: 'elsewhere', type: 'comment' })
  await sql`
    update public.reactions set body = '…', auth_user_fk = null, user_fk = null, deleted_at = now(), removed_by = 'author'
    where id = ${rootFk}`
  for (const sourceType of ['comment', 'invitation_received', 'content_removed']) {
    await newNotification(regionFk, member, sourceType)
  }
  await sql`insert into public.region_counters (region_fk, events) values (${regionFk}, 1) on conflict do nothing`
  await sql`insert into public.user_counters (auth_user_fk, notifications) values (${member.authId}, 1) on conflict do nothing`
  return { emoji, event: eventFk, reply, root: rootFk }
}

const newReport = (regionFk: number, reporter: SeedUser) => sql`
  insert into public.content_reports (region_fk, reporter_fk, object_type, object_id, ground)
  values (${regionFk}, ${reporter.userId}, 'route', ${String(regionFk)}, 'spam')`

async function newReaction(
  regionFk: number,
  eventFk: number,
  by: SeedUser,
  { body, parentFk = null, type }: { body: string; parentFk?: null | number; type: 'comment' | 'emoji' },
  db: typeof sql = sql,
): Promise<number> {
  const [{ id }] = await db<{ id: number }[]>`
    insert into public.reactions (region_fk, event_fk, parent_fk, type, body, auth_user_fk, user_fk)
    values (${regionFk}, ${eventFk}, ${parentFk}, ${type}, ${body}, ${by.authId}, ${by.userId}) returning id`
  return id
}

const newNotification = (regionFk: number, to: SeedUser, sourceType: string) => sql`
  insert into public.notifications (region_fk, auth_user_fk, user_fk, source_type)
  values (${regionFk}, ${to.authId}, ${to.userId}, ${sourceType})`

/** The ids of one table's rows an account holds in one region, after replicating. */
async function heldIds(
  authId: string,
  table: string,
  region: number,
  streams?: Record<string, RequestedStream[]>,
): Promise<number[]> {
  await replicate()
  const rows = (await holdings(authId, streams)).filter(
    (row) => row.table === table && Number(row.data.region_fk) === region,
  )
  // A row matching two branches of one query is emitted twice into one bucket.
  return [...new Set(rows.map((row) => Number(row.data.nid ?? row.data.id)))].sort((a, b) => a - b)
}

const sorted = (ids: number[]) => [...ids].sort((a, b) => a - b)

/** A fresh region of the insider's for a test that fills a window, dropped in `afterAll`. */
async function newWindowRegion(member = users.insider): Promise<SeededRegion> {
  const made = await seedFeedRegion(REGION_NAME, member)
  seededRegions.push(made)
  return made
}

beforeAll(async () => {
  if (!reachable) return
  users = { ...(await seedUsers({ insider: 'user@grnyte.rocks' })), outsider: await createThrowawayUser('streams') }
  await removeFixtures()
  ;[regionA, regionB] = await seedTwoRegions([REGION_A, REGION_B], users.insider, users.outsider, 'region_user')
  threadA = await seedRegionContent(regionA, users.insider)
  await seedRegionContent(regionB, users.outsider)
  // A second reporter in region A, who is no member of it.
  await newReport(regionA, users.outsider)
  await replicate()
}, 60_000)

afterAll(async () => {
  if (reachable) {
    await removeFixtures()
    await dropThrowawayUser(users.outsider)
  }
  await sql.end()
})

it('checks every table a stream syncs, so a new one cannot slip past the boundary unchecked', () => {
  expect([...REGION_TABLES, ...GLOBAL_TABLES].sort()).toEqual(syncedTables)
})

it('syncs no push registration: a device token never leaves the server', () => {
  expect(syncedTables).not.toContain('device_push_tokens')
  expect(readFileSync(SYNC_CONFIG_PATH, 'utf8')).not.toContain('device_push_tokens')
})

describe.skipIf(!reachable)('synced reads never cross the region boundary', () => {
  it('gives a member every table of their region and nothing of another', async () => {
    const held = regionsByTable(await holdings(users.insider.authId))

    expect(held).toEqual(Object.fromEntries([...REGION_TABLES, 'regions'].sort().map((table) => [table, [regionA]])))
  })

  it('gives the other region member exactly their own region', async () => {
    const held = regionsByTable(await holdings(users.outsider.authId))

    expect(held).toEqual(Object.fromEntries([...REGION_TABLES, 'regions'].sort().map((table) => [table, [regionB]])))
  })

  it('gives an account with no memberships only the shared reference tables', async () => {
    const tables = new Set((await holdings(NOBODY)).map((row) => row.table))

    expect([...tables].sort()).toEqual(['app_versions', 'grades', 'role_permissions'])
  })

  it('syncs another account only when it shares a region, and only your own settings and role', async () => {
    const held = await holdings(users.insider.authId)
    const userIds = held.filter((row) => row.table === 'users').map((row) => Number(row.data.id))
    const settingsOwners = held.filter((row) => row.table === 'user_settings').map((row) => row.data.auth_user_fk)
    const roleOwners = held.filter((row) => row.table === 'user_roles').map((row) => row.data.auth_user_fk)

    expect(userIds).toContain(users.insider.userId)
    expect(userIds).not.toContain(users.outsider.userId)
    expect(new Set(settingsOwners)).toEqual(new Set([users.insider.authId]))
    expect(roleOwners.filter((owner) => owner !== users.insider.authId)).toEqual([])
  })

  it("holds a member's own open reports, never another reporter's in the same region", async () => {
    const reports = (await holdings(users.insider.authId)).filter((row) => row.table === 'content_reports')

    expect(reports.map(({ data }) => [Number(data.region_fk), Number(data.reporter_fk)])).toEqual([
      [regionA, users.insider.userId],
    ])
  })

  it('holds no report of a region the reporter is no active member of', async () => {
    await sql`
      insert into public.region_members (region_fk, role, is_active, auth_user_fk, user_fk)
      values (${regionA}, 'region_user', false, ${users.outsider.authId}, ${users.outsider.userId})`
    try {
      await replicate()
      const reports = (await holdings(users.outsider.authId)).filter((row) => row.table === 'content_reports')

      expect(reports.map(({ data }) => Number(data.region_fk))).toEqual([regionB])
    } finally {
      await sql`delete from public.region_members where region_fk = ${regionA} and user_fk = ${users.outsider.userId}`
      await replicate()
    }
  })

  it("holds the account's own notifications marker and nobody else's", async () => {
    const owners = (await holdings(users.insider.authId))
      .filter((row) => row.table === 'user_counters')
      .map((row) => row.data.auth_user_fk)

    expect(owners).toEqual([users.insider.authId])
  })

  it('syncs an ascent under its device id, keeping its serial as nid', async () => {
    const [ascent] = await sql<{ id: number; uuid: string }[]>`
      select id, uuid from public.ascents where region_fk = ${regionA}`
    const held = (await holdings(users.insider.authId)).filter((row) => row.table === 'ascents')

    expect(held.map((row) => [row.data.id, Number(row.data.nid)])).toEqual([[ascent.uuid, ascent.id]])
  })

  it('syncs areas, blocks and routes under their device id, keeping their serial as nid', async () => {
    const held = await holdings(users.insider.authId)
    for (const table of ['areas', 'blocks', 'routes']) {
      const stored = await sql<{ id: number; uuid: string }[]>`
        select id, uuid from ${sql(`public.${table}`)} where region_fk = ${regionA} and deleted_at is null order by id`
      const synced = held
        .filter((row) => row.table === table)
        .map((row) => [row.data.id, Number(row.data.nid)])
        .sort((a, b) => Number(a[1]) - Number(b[1]))

      expect(synced, table).toEqual(stored.map((row) => [row.uuid, row.id]))
    }
  })

  it("holds the marker of the member's region and of no other", async () => {
    const regions = (await holdings(users.insider.authId))
      .filter((row) => row.table === 'region_counters')
      .map((row) => Number(row.data.region_fk))

    expect(regions).toEqual([regionA])
  })

  it("keeps a former member's name for those still in the region, and nothing of the region for them", async () => {
    // Their ascents stay in the region's activity, so the name they were logged under has to stay readable too.
    await sql`
      insert into public.region_members (region_fk, role, is_active, auth_user_fk, user_fk)
      values (${regionA}, 'region_user', false, ${users.outsider.authId}, ${users.outsider.userId})`
    try {
      await replicate()
      const insiderSees = (await holdings(users.insider.authId)).filter((row) => row.table === 'users')
      const formerGets = regionsByTable(await holdings(users.outsider.authId))

      expect(insiderSees.map((row) => Number(row.data.id))).toContain(users.outsider.userId)
      expect(Object.values(formerGets).flat()).not.toContain(regionA)
    } finally {
      await sql`delete from public.region_members where region_fk = ${regionA} and user_fk = ${users.outsider.userId}`
      await replicate()
    }
  })

  it('syncs nothing at all to a contested signup, whatever the flag holds', async () => {
    // The app refuses these tokens (`isContested`); GoTrue still issues them to whoever knows the password.
    for (const flag of [true, false, '2026-11-07T10:00:00Z']) {
      const thread = { thread: [{ opaque_id: 1, parameters: { event_id: threadA.event }, priorityOverride: null }] }
      const held = await world.holdings(users.insider.authId, thread, { app_metadata: { contested_signup: flag } })

      expect(held).toEqual([])
    }
  })

  it('ignores a region the client names in its subscription', async () => {
    const asking: RequestedStream[] = [{ opaque_id: 1, parameters: { region_id: regionA }, priorityOverride: null }]
    const streams = Object.fromEntries(
      ['guidebook', 'map', 'media', 'members', 'region_activity'].map((name) => [name, asking]),
    )
    const held = regionsByTable(await holdings(users.outsider.authId, streams))

    expect(Object.values(held).flat()).not.toContain(regionA)
  })

  it('keeps a deleted area or block off the device', async () => {
    await sql`update public.areas set deleted_at = now() where region_fk = ${regionA}`
    await sql`update public.blocks set deleted_at = now() where region_fk = ${regionA}`
    try {
      await replicate()
      const held = regionsByTable(await holdings(users.insider.authId))

      expect(held.areas).toBeUndefined()
      expect(held.blocks).toBeUndefined()
      expect(held.routes).toEqual([regionA])
    } finally {
      await sql`update public.areas set deleted_at = null where region_fk = ${regionA}`
      await sql`update public.blocks set deleted_at = null where region_fk = ${regionA}`
      await replicate()
    }
  })

  it('stops syncing a region once the membership is deactivated', async () => {
    await sql`update public.region_members set is_active = false where region_fk = ${regionA}`
    try {
      await replicate()
      const held = await holdings(users.insider.authId)
      const outliving = held.filter((row) => (OUTLIVES_MEMBERSHIP as readonly unknown[]).includes(row.data.source_type))

      expect(Object.values(regionsByTable(held.filter((row) => !outliving.includes(row)))).flat()).not.toContain(
        regionA,
      )
      expect(outliving.map((row) => row.data.source_type)).toEqual(['content_removed'])
    } finally {
      await sql`update public.region_members set is_active = true where region_fk = ${regionA}`
      await replicate()
    }
  })

  it('holds only the region row where the active role may not read it', async () => {
    // RLS answers `app_admin` no region row (`authorize_in_region('region.read')`), its own membership included.
    await sql`
      insert into public.region_members (region_fk, role, is_active, auth_user_fk, user_fk)
      values (${regionA}, 'app_admin', true, ${users.outsider.authId}, ${users.outsider.userId})`
    try {
      await replicate()
      const rows = await holdings(users.outsider.authId)
      const held = regionsByTable(rows)
      const userIds = rows.filter((row) => row.table === 'users').map((row) => Number(row.data.id))

      expect(Object.keys(held).filter((table) => held[table].includes(regionA))).toEqual(['regions'])
      expect(userIds).not.toContain(users.insider.userId)
    } finally {
      await sql`delete from public.region_members where region_fk = ${regionA} and user_fk = ${users.outsider.userId}`
      await replicate()
    }
  })

  it('gives every role granted region.read the whole region', async () => {
    const granted = await sql<{ role: string }[]>`
      select role from public.role_permissions where permission = 'region.read' order by role::text`
    try {
      for (const { role } of granted) {
        await sql`update public.region_members set role = ${role} where region_fk = ${regionA}`
        await replicate()
        const held = regionsByTable(await holdings(users.insider.authId))

        expect(held, role).toEqual(
          Object.fromEntries([...REGION_TABLES, 'regions'].sort().map((table) => [table, [regionA]])),
        )
      }
    } finally {
      await sql`update public.region_members set role = 'region_user' where region_fk = ${regionA}`
      await replicate()
    }
  })

  it('names exactly the roles role_permissions grants region.read, wherever a stream reads a region', async () => {
    const config = readFileSync(SYNC_CONFIG_PATH, 'utf8')
    const lists = [...config.matchAll(/role IN '(\[[^']*\])'/g)].map((match) => JSON.parse(match[1]))
    const granted = await sql<{ role: string }[]>`
      select role from public.role_permissions where permission = 'region.read' order by role::text`

    // Every membership lookup but the one whose policy admits any active role (`regions`).
    expect(lists).toHaveLength(config.match(/FROM region_members WHERE auth_user_fk = auth\.user_id\(\)/g)!.length - 1)
    for (const list of lists) expect(list).toEqual(granted.map((row) => row.role))
  })
})

describe.skipIf(!reachable)('the feed window: the newest 100 feed-visible events per region and category', () => {
  const insider = () => users.insider
  const events = (seeded: SeededRegion) => heldIds(insider().authId, 'events', seeded.region)

  it('holds a new ascent event at once, before any worker run, and nothing of another region', async () => {
    const seeded = await newWindowRegion()
    // A batch tail is never feed-visible, so only the flag keeps it off.
    await sql`
      insert into public.events (region_fk, ascent_fk, actor_fk, verb, batch)
      values (${seeded.region}, ${seeded.ascent}, ${insider().userId}, 'create', 'tail')`
    const [id] = await ascentEvents(seeded, insider(), 1)

    expect(await events(seeded)).toEqual([id])
    expect(await heldIds(insider().authId, 'events', regionB)).toEqual([])
  })

  it('holds the newest 100 of 101 after a worker run', async () => {
    const seeded = await newWindowRegion()
    const ids = await ascentEvents(seeded, insider(), 101)
    await settle([seeded.region])

    expect(await events(seeded)).toEqual(ids.slice(1))
  })

  it('pushes out both of the oldest when one write adds two events', async () => {
    const seeded = await newWindowRegion()
    const ids = await ascentEvents(seeded, insider(), 100, { endsAgo: 10 })
    await settle([seeded.region])
    const added = await ascentEvents(seeded, insider(), 2)
    await settle([seeded.region])

    expect(await events(seeded)).toEqual([...ids.slice(2), ...added])
  })

  it("takes the oldest event's changes and root emoji with it, and never holds a comment", async () => {
    const seeded = await newWindowRegion()
    const ids = await ascentEvents(seeded, insider(), 100, { endsAgo: 10 })
    const [oldest, newest] = [ids[0], ids[99]]
    const change = async (eventFk: number) => {
      const [{ id }] = await sql<{ id: number }[]>`
        insert into public.changes (region_fk, event_fk, column_name, new_value)
        values (${seeded.region}, ${eventFk}, 'grade', '7a') returning id`
      return id
    }
    const emoji = (eventFk: number) => newReaction(seeded.region, eventFk, insider(), { body: '🔥', type: 'emoji' })
    const [oldChange, oldEmoji, newChange, newEmoji] = [
      await change(oldest),
      await emoji(oldest),
      await change(newest),
      await emoji(newest),
    ]
    await newReaction(seeded.region, newest, insider(), { body: 'nice', type: 'comment' })
    await settle([seeded.region])

    expect(await heldIds(insider().authId, 'changes', seeded.region)).toEqual([oldChange, newChange])
    expect(await heldIds(insider().authId, 'reactions', seeded.region)).toEqual([oldEmoji, newEmoji])

    await ascentEvents(seeded, insider(), 1)
    await settle([seeded.region])

    expect(await heldIds(insider().authId, 'changes', seeded.region)).toEqual([newChange])
    expect(await heldIds(insider().authId, 'reactions', seeded.region)).toEqual([newEmoji])
  })

  it('brings the 101st back when a windowed event is deleted', async () => {
    const seeded = await newWindowRegion()
    const ids = await ascentEvents(seeded, insider(), 101)
    await settle([seeded.region])
    await sql`delete from public.events where id = ${ids[100]}`
    await settle([seeded.region])

    expect(await events(seeded)).toEqual(ids.slice(0, 100))
  })

  it("holds an emoji or change added after its event at once, and never a reply's emoji", async () => {
    const seeded = await newWindowRegion()
    const [eventFk] = await ascentEvents(seeded, insider(), 1)
    const [{ id: change }] = await sql<{ id: number }[]>`
      insert into public.changes (region_fk, event_fk, column_name, new_value)
      values (${seeded.region}, ${eventFk}, 'grade', '7a') returning id`
    const emoji = await newReaction(seeded.region, eventFk, insider(), { body: '🔥', type: 'emoji' })
    const comment = await newReaction(seeded.region, eventFk, insider(), { body: 'nice', type: 'comment' })
    await newReaction(seeded.region, eventFk, insider(), { body: '👍', parentFk: comment, type: 'emoji' })

    expect(await heldIds(insider().authId, 'changes', seeded.region)).toEqual([change])
    expect(await heldIds(insider().authId, 'reactions', seeded.region)).toEqual([emoji])
  })

  it('drops an emoji added while another write pushed its event out', async () => {
    const seeded = await newWindowRegion()
    const ids = await ascentEvents(seeded, insider(), 100, { endsAgo: 10 })
    await settle([seeded.region])
    // The emoji copies the flag while it is still set; the push-out commits and is worked before the emoji commits.
    const reacting = holdOpen((tx) => newReaction(seeded.region, ids[0], insider(), { body: '🔥', type: 'emoji' }, tx))
    await reacting.opened
    await ascentEvents(seeded, insider(), 1)
    await settle([seeded.region])
    await reacting.commit()
    await settle([seeded.region])

    expect(await heldIds(insider().authId, 'reactions', seeded.region)).toEqual([])
  })

  it('counts a bulk import once', async () => {
    const seeded = await newWindowRegion()
    const ids = await ascentEvents(seeded, insider(), 100, { endsAgo: 100 })
    await settle([seeded.region])
    const [{ head }] = await sql<{ head: number }[]>`
      with batch as (
        insert into public.events (region_fk, ascent_fk, actor_fk, verb, batch, batch_size, created_at)
        select ${seeded.region}, ${seeded.ascent}, ${insider().userId}, 'create', '__import__',
          case when g = 50 then 50 end, now() - make_interval(secs => 50 - g)
        from generate_series(1, 50) g
        returning id, batch_size)
      select id as head from batch where batch_size is not null`
    await settle([seeded.region])

    expect(await events(seeded)).toEqual([...ids.slice(1), head])
  })

  it('holds an older event whose time is rewritten to now, and lets the one it displaced go', async () => {
    const seeded = await newWindowRegion()
    const ids = await ascentEvents(seeded, insider(), 101)
    await settle([seeded.region])
    // The fold's refloat (`event.server.ts`).
    await sql`update public.events set created_at = clock_timestamp() where id = ${ids[0]}`
    await settle([seeded.region])

    expect(await events(seeded)).toEqual(sorted([ids[0], ...ids.slice(2)]))
  })

  it("updates both regions' holdings when an event moves to another region", async () => {
    const [from, to] = [await newWindowRegion(), await newWindowRegion()]
    const ids = await ascentEvents(from, insider(), 101)
    await settle([from.region])
    // `carryLog` (`regionMove.ts`), with triggers on.
    await sql`update public.events set region_fk = ${to.region} where id = ${ids[100]}`
    await settle([from.region, to.region])

    expect(await events(from)).toEqual(ids.slice(0, 100))
    expect(await events(to)).toEqual([ids[100]])
  })
})

/** An event about one object, `ago` seconds old. */
async function objectEvent(seeded: SeededRegion, column: 'area_fk' | 'block_fk' | 'route_fk', id: number, ago: number) {
  const [row] = await sql<{ id: number }[]>`
    insert into public.events (region_fk, actor_fk, verb, ${sql(column)}, created_at)
    values (${seeded.region}, ${users.insider.userId}, 'update', ${id}, now() - make_interval(secs => ${ago}::int))
    returning id`
  return row.id
}

/** 100 newer edits that name no area, block or route: a media removal is an `update` with an ascent object. */
const fillUpdates = (seeded: SeededRegion) => sql`
  insert into public.events (region_fk, ascent_fk, actor_fk, verb, created_at)
  select ${seeded.region}, ${seeded.ascent}, ${users.insider.userId}, 'remove', now() - make_interval(secs => 100 - g)
  from generate_series(1, 100) g`

describe.skipIf(!reachable)('the newest event of every area, block and route', () => {
  const events = (seeded: SeededRegion) => heldIds(users.insider.authId, 'events', seeded.region)

  it('holds an area, block and route its newest event after it leaves the window', async () => {
    const seeded = await newWindowRegion()
    const newest = [
      await objectEvent(seeded, 'area_fk', seeded.area, 3000),
      await objectEvent(seeded, 'block_fk', seeded.block, 2000),
      await objectEvent(seeded, 'route_fk', seeded.route, 1000),
    ]
    await fillUpdates(seeded)
    await settle([seeded.region])

    expect(await events(seeded)).toEqual(expect.arrayContaining(newest))
  })

  it("holds a reorder as each moved block's newest event", async () => {
    const seeded = await newWindowRegion()
    const own = await objectEvent(seeded, 'block_fk', seeded.block, 3000)
    const reorder = await objectEvent(seeded, 'area_fk', seeded.area, 2000)
    await sql`
      insert into public.changes (region_fk, event_fk, column_name, old_value, new_value, block_fk)
      values (${seeded.region}, ${reorder}, 'order', '0', '1', ${seeded.block})`
    await objectEvent(seeded, 'area_fk', seeded.area, 1000)
    await fillUpdates(seeded)
    await settle([seeded.region])
    const held = await events(seeded)

    expect(held).toContain(reorder)
    expect(held).not.toContain(own)
  })

  it("holds the next newest once an entity's newest event is deleted", async () => {
    const seeded = await newWindowRegion()
    const older = await objectEvent(seeded, 'route_fk', seeded.route, 3000)
    const newer = await objectEvent(seeded, 'route_fk', seeded.route, 2000)
    await fillUpdates(seeded)
    await settle([seeded.region])
    expect(await events(seeded)).not.toContain(older)

    await sql`delete from public.events where id = ${newer}`
    await settle([seeded.region])

    expect(await events(seeded)).toContain(older)
  })

  it("moves a merged route's newest event to the kept route", async () => {
    const seeded = await newWindowRegion()
    const [{ id: merged }] = await sql<{ id: number }[]>`
      insert into public.routes (name, block_fk, region_fk, created_by)
      values ('__flags_merged__', ${seeded.block}, ${seeded.region}, ${users.insider.userId}) returning id`
    const kept = await objectEvent(seeded, 'route_fk', seeded.route, 3000)
    const moved = await objectEvent(seeded, 'route_fk', merged, 2000)
    await fillUpdates(seeded)
    await settle([seeded.region])
    // The guidebook import's merge (`guidebookApply.ts`).
    await sql`update public.events set route_fk = ${seeded.route} where route_fk = ${merged}`
    await sql`update public.changes set route_fk = ${seeded.route} where route_fk = ${merged}`
    await settle([seeded.region])
    const held = await events(seeded)

    expect(held).toContain(moved)
    expect(held).not.toContain(kept)
  })

  it('drops the pointer to an event deleted with triggers off, and holds what the server reads', async () => {
    const seeded = await newWindowRegion()
    await objectEvent(seeded, 'route_fk', seeded.route, 3000)
    const gone = await objectEvent(seeded, 'route_fk', seeded.route, 2000)
    await fillUpdates(seeded)
    await settle([seeded.region])
    await sql.begin(async (tx) => {
      await tx`set local session_replication_role = replica`
      await tx`delete from public.events where id = ${gone}`
    })
    await sql`select sync_internal.enqueue_region(${seeded.region}::int)`
    const [{ pointing }] = await sql<{ pointing: number }[]>`
      select count(*)::int as pointing from sync_internal.latest_events where event_fk = ${gone}`
    await settle([seeded.region])
    const ctx = { authUserId: users.insider.authId, pageState: await getUserPermissions(users.insider.authId) }
    const [server] = (await zero.run(
      queries.listEvents.fn({ args: { limit: 1, scope: { id: seeded.route, type: 'route' } }, ctx }) as never,
    )) as { id: number }[]
    await replicate()
    const routeEvents = (await holdings(users.insider.authId)).filter(
      (row) => row.table === 'events' && Number(row.data.route_fk) === seeded.route,
    )

    expect(pointing).toBe(0)
    expect(routeEvents.map((row) => Number(row.data.id))).toEqual([server.id])
  })
})

describe.skipIf(!reachable)("the inbox: the account's own readable notifications", () => {
  // A member's outliving row matches both branches, so it arrives in two buckets: one row on the device.
  const notifications = async (authId: string) => {
    await replicate()
    const rows = (await holdings(authId)).filter((row) => row.table === 'notifications')
    return [...new Map(rows.map((row) => [row.data.id, row])).values()]
  }

  it("holds the account's own notifications and never another member's", async () => {
    await sql`
      insert into public.region_members (region_fk, role, is_active, auth_user_fk, user_fk)
      values (${regionA}, 'region_user', true, ${users.outsider.authId}, ${users.outsider.userId})`
    await newNotification(regionA, users.outsider, 'comment')
    try {
      const owners = (await notifications(users.insider.authId)).map((row) => row.data.auth_user_fk)

      expect(owners.length).toBeGreaterThan(0)
      expect(new Set(owners)).toEqual(new Set([users.insider.authId]))
    } finally {
      await sql`delete from public.notifications where region_fk = ${regionA} and auth_user_fk = ${users.outsider.authId}`
      await sql`delete from public.region_members where region_fk = ${regionA} and user_fk = ${users.outsider.userId}`
    }
  })

  it('never holds a kind that only queues a push', async () => {
    const kinds = (await notifications(users.insider.authId)).map((row) => row.data.source_type)

    expect(kinds.sort()).toEqual(['comment', 'content_removed'])
  })

  it("lets a left region's notifications go, except a kind that outlives membership", async () => {
    await sql`update public.region_members set is_active = false where region_fk = ${regionA}`
    try {
      const kinds = (await notifications(users.insider.authId)).map((row) => row.data.source_type)

      expect(kinds).toEqual(['content_removed'])
    } finally {
      await sql`update public.region_members set is_active = true where region_fk = ${regionA}`
    }
  })

  it('names exactly the queue-only and outliving kinds of sourceType.ts', () => {
    const config = readFileSync(SYNC_CONFIG_PATH, 'utf8')
    const list = (pattern: RegExp) => JSON.parse(pattern.exec(config)?.[1] ?? 'null')

    expect(list(/source_type NOT IN '(\[[^']*\])'/)).toEqual(QUEUE_ONLY)
    expect(list(/OR source_type IN '(\[[^']*\])'/)).toEqual(OUTLIVES_MEMBERSHIP)
  })
})

describe.skipIf(!reachable)('the thread: one event, only while asked for', () => {
  const asking = (eventId: number): Record<string, RequestedStream[]> => ({
    thread: [{ opaque_id: 1, parameters: { event_id: eventId }, priorityOverride: null }],
  })

  it("holds every comment, reply and live emoji of the asked event, and nothing of another's", async () => {
    const held = await heldIds(users.insider.authId, 'reactions', regionA, asking(threadA.event))

    expect(held).toEqual(sorted([threadA.emoji, threadA.root, threadA.reply]))
  })

  it('holds nothing for a non-member who names the event', async () => {
    expect(await heldIds(users.outsider.authId, 'reactions', regionA, asking(threadA.event))).toEqual([])
  })

  it('syncs a comment under its device id, keeping its serial as nid', async () => {
    const id = await newReaction(regionA, threadA.event, users.insider, { body: 'uuid', type: 'comment' })
    try {
      const [{ uuid }] = await sql<{ uuid: string }[]>`select uuid from public.reactions where id = ${id}`
      await replicate()
      const held = (await holdings(users.insider.authId, asking(threadA.event))).filter(
        (row) => row.table === 'reactions' && Number(row.data.nid) === id,
      )

      expect([...new Set(held.map((row) => row.data.id))]).toEqual([uuid])
    } finally {
      await sql`delete from public.reactions where id = ${id}`
    }
  })

  it('carries neither words nor author of a root removed while it has a live reply', async () => {
    const root = await newReaction(regionA, threadA.event, users.insider, { body: 'words', type: 'comment' })
    await newReaction(regionA, threadA.event, users.insider, { body: 'reply', parentFk: root, type: 'comment' })
    try {
      const comment = await db.query.reactions.findFirst({ where: eq(reactions.id, root) })
      await db.transaction((tx) => writeCommentDelete(tx, { comment: comment! }, () => {}))
      await replicate()
      const [held] = (await holdings(users.insider.authId, asking(threadA.event))).filter(
        (row) => row.table === 'reactions' && Number(row.data.nid) === root,
      )

      expect([held.data.body, held.data.auth_user_fk, held.data.user_fk]).toEqual([ERASED_COMMENT, null, null])
    } finally {
      await sql`delete from public.reactions where id = ${root} or parent_fk = ${root}`
    }
  })

  it('costs one thread bucket per member region', async () => {
    // The outsider is a member of B and of two more regions.
    await newWindowRegion(users.outsider)
    await newWindowRegion(users.outsider)
    await replicate()
    const buckets = await world.buckets(users.outsider.authId, asking(threadA.event))

    expect(buckets.filter((bucket) => bucket.startsWith('thread'))).toHaveLength(3)
  })
})

describe.skipIf(!reachable)('the new streams and the region boundary', () => {
  const NEW_TABLES = ['changes', 'events', 'notifications', 'reactions']

  it('holds nothing of a region where the active role may not read it', async () => {
    // RLS answers `app_admin` no events (`read.remote.test.ts`), so neither may the device.
    await sql`
      insert into public.region_members (region_fk, role, is_active, auth_user_fk, user_fk)
      values (${regionA}, 'app_admin', true, ${users.outsider.authId}, ${users.outsider.userId})`
    await newNotification(regionA, users.outsider, 'comment')
    try {
      await replicate()
      const held = regionsByTable(await holdings(users.outsider.authId))

      expect(NEW_TABLES.filter((table) => held[table]?.includes(regionA))).toEqual([])
    } finally {
      await sql`delete from public.notifications where region_fk = ${regionA} and auth_user_fk = ${users.outsider.authId}`
      await sql`delete from public.region_members where region_fk = ${regionA} and user_fk = ${users.outsider.userId}`
      await replicate()
    }
  })
})
