import { seedEventRegion, zero } from '$lib/entities/feed/event/emit/testContext'
import type { NotificationListItem } from '$lib/entities/feed/notification/model/dto'
import { toNotification, type NotificationRow } from '$lib/entities/feed/notification/model/mapper'
/**
 * The inbox and the unread count on the device against the server's reads: real rows on the throwaway DB, what the
 * reader's device would hold loaded into a Node PowerSync database, both answers mapped through `toNotification`.
 */
import {
  createThrowawayUser,
  dropThrowawayUser,
  reachable,
  seedRegion,
  sql,
  type SeedUser,
} from '$lib/infra/db/connection/testDb'
import { queries } from '$lib/sync/zero/query/queries'
import { cardRow, NOTIFICATION_ROW } from '@grnyte/shared/powersync/cardTree'
import { appSchema } from '@grnyte/shared/powersync/schema'
import { INBOX_SQL, UNREAD_SQL } from '@grnyte/shared/powersync/sql'
import { PowerSyncDatabase } from '@powersync/node'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { loadDevice } from '../evaluate.server'

type Region = NonNullable<Awaited<ReturnType<typeof seedEventRegion>>>

let dir: string
let db: PowerSyncDatabase
let region: Region
let left: Awaited<ReturnType<typeof seedRegion>>
let actor: SeedUser
let stranger: SeedUser
let goneRow = 0
let removedRow = 0
let strangerRow = 0
// Every row is stamped pushed: the push task's tests scan the oldest unpushed rows of the whole table.

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'grnyte-inbox-'))
  db = new PowerSyncDatabase({
    database: { dbFilename: 'inbox.sqlite', dbLocation: dir, implementation: { type: 'node:sqlite' } },
    schema: appSchema,
  })
  await db.waitForReady()
  if (!reachable) return
  region = (await seedEventRegion('inbox_device'))!
  left = await seedRegion('__inbox_device_left_region__')
  actor = await createThrowawayUser('inbox_actor')
  stranger = await createThrowawayUser('inbox_stranger')
  await sql`
    insert into public.region_members (region_fk, role, is_active, auth_user_fk, user_fk)
    values (${region.regionId}, 'region_user', true, ${actor.authId}, ${actor.userId})`
  const [reader] = await sql<
    { authId: string }[]
  >`select auth_user_fk as "authId" from public.users where id = ${region.memberId}`
  const [{ id: goneId }] = await sql<{ id: number }[]>`
    select id from public.routes where region_fk = ${region.regionId} and deleted_at is not null`
  const [{ id: ascentId }] = await sql<
    { id: number }[]
  >`select id from public.ascents where region_fk = ${region.regionId}`
  const [{ id: blockId }] = await sql<
    { id: number }[]
  >`select id from public.blocks where region_fk = ${region.regionId}`

  // Older and unread: past the 50 the inbox lists, and past the 100 the badge counts.
  await sql`
    insert into public.notifications
      (region_fk, actor_fk, auth_user_fk, source_type, user_fk, object_ref, created_at, pushed_at)
    select ${region.regionId}, ${actor.userId}, ${reader.authId}, 'mention', ${region.memberId}, 'bulk-' || i,
      now() - interval '1 day' - make_interval(mins => i), now()
    from generate_series(1, 110) i`
  // One row per object column, newest, so the 50 listed draw every kind of entity.
  const objects: [string, number | string][] = [
    ['area_fk', region.areaId],
    ['block_fk', blockId],
    ['route_fk', region.routeId],
    ['ascent_fk', ascentId],
    ['file_fk', region.fileId],
    ['subject_fk', actor.userId],
    ['route_fk', goneId],
  ]
  for (const [index, [column, id]] of objects.entries()) {
    const [{ id: row }] = await sql<{ id: number }[]>`
      insert into public.notifications
        (region_fk, actor_fk, auth_user_fk, source_type, user_fk, ${sql(column)}, created_at, pushed_at)
      values (${region.regionId}, ${actor.userId}, ${reader.authId}, 'mention', ${region.memberId}, ${id},
        now() - make_interval(secs => ${index}), now())
      returning id`
    if (id === goneId) goneRow = row
  }
  // An actor who shares no region with the reader (left since): the device holds no user row, so no name.
  ;[{ id: strangerRow }] = await sql<{ id: number }[]>`
    insert into public.notifications (region_fk, actor_fk, auth_user_fk, source_type, user_fk, created_at, pushed_at)
    values (${region.regionId}, ${stranger.userId}, ${reader.authId}, 'mention', ${region.memberId},
      now() - interval '7 seconds', now())
    returning id`
  // A removal notice from a region the reader never joined, newest: it outlives membership, so both list it.
  ;[{ id: removedRow }] = await sql<{ id: number }[]>`
    insert into public.notifications (region_fk, auth_user_fk, source_type, user_fk, read_at, pushed_at)
    values (${left.regionId}, ${reader.authId}, 'content_removed', ${region.memberId}, now(), now())
    returning id`
  await loadDevice(db, reader.authId, (table) => sql`select * from ${sql('public.' + table)}`)
}, 120_000)

afterAll(async () => {
  await db?.close()
  rmSync(dir, { force: true, recursive: true })
  if (reachable) {
    await sql`delete from public.notifications where user_fk = ${region.memberId}`
    await sql`delete from public.region_members where user_fk = ${actor.userId}`
    await region.drop()
    await sql`delete from public.region_members where region_fk = ${left.regionId}`
    await sql`delete from public.regions where id = ${left.regionId}`
    await dropThrowawayUser(actor)
    await dropThrowawayUser(stranger)
  }
  await sql.end()
}, 120_000)

const toMs = (item: NotificationListItem): NotificationListItem => ({
  ...item,
  createdAt: Math.floor(item.createdAt),
  entity:
    item.entity?.files == null
      ? item.entity
      : { ...item.entity, files: item.entity.files.map((f) => ({ ...f, createdAt: Math.floor(f.createdAt) })) },
  readAt: item.readAt == null ? undefined : Math.floor(item.readAt),
})

async function device(settled = true): Promise<NotificationListItem[]> {
  const rows = await db.getAll<{ row: string }>(INBOX_SQL)
  return rows.map((row) =>
    toNotification(cardRow(NOTIFICATION_ROW, JSON.parse(row.row)) as NotificationRow, [], settled),
  )
}

async function server(): Promise<NotificationListItem[]> {
  const rows = (await zero.run(
    queries.listNotifications.fn({ args: {}, ctx: region.ctx }) as never,
  )) as NotificationRow[]
  return rows.map((row) => toMs(toNotification(row, [])))
}

describe.skipIf(!reachable)('the inbox on the device', () => {
  it('lists the newest 50 as the server does, a removal from another region included, a deleted subject drawn as gone', async () => {
    const ours = await device()
    const theirs = await server()
    expect(ours.map((item) => item.id)).toEqual(theirs.map((item) => item.id))
    expect(ours).toHaveLength(50)
    expect(ours.map((item) => item.id)).toContain(removedRow)
    const shared = (item: NotificationListItem) => item.id !== goneRow && item.id !== strangerRow
    expect(ours.filter(shared)).toEqual(theirs.filter(shared))
    // An actor with no shared region is "Someone" once members settled, and still loading before.
    expect(ours.find((item) => item.id === strangerRow)?.actor).toEqual({ id: null, name: 'Someone' })
    const early = await device(false)
    expect(early.find((item) => item.id === strangerRow)?.actor).toEqual({ id: stranger.userId, name: '' })
    const types = new Set(ours.flatMap((item) => (item.entity == null ? [] : [item.object?.type])))
    expect([...types].sort()).toEqual(['area', 'ascent', 'block', 'file', 'route', 'user'])
    expect([
      ours.find((item) => item.id === goneRow)?.entity,
      theirs.find((item) => item.id === goneRow)?.entity?.name,
    ]).toEqual([undefined, 'Gone'])
  })

  it('counts unread up to the cap, as the server does', async () => {
    const ours = await db.getAll<{ nid: number }>(UNREAD_SQL, [100])
    const theirs = await zero.run(
      queries.countUnreadNotifications.fn({ args: { limit: 100 }, ctx: region.ctx }) as never,
    )
    expect(ours).toHaveLength(100)
    expect(ours).toHaveLength((theirs as unknown[]).length)
  })
})
