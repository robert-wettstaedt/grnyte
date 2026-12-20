/** Args name an existing row by serial or by its device uuid; a uuid outside the caller's regions is not found. */
import {
  createThrowawayUser,
  dropGuidebookRegion,
  dropThrowawayUser,
  reachable,
  seedBlock,
  seedMember,
  seedRegion,
  sql,
} from '$lib/infra/db/connection/testDb'
import { pushRefusal, seedWriter, writeClient } from '$lib/infra/remote/harness/testHarness'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

let client: Awaited<ReturnType<typeof seedWriter>>['client']
let regionId: number
let userId: number
let otherRegionId: number

beforeAll(async () => {
  if (!reachable) return
  const writer = await seedWriter('__row_by_uuid_region__', 'region_admin')
  ;({ client, regionId } = writer)
  userId = writer.user.userId
  otherRegionId = (await seedRegion('__row_by_uuid_other__', 'region_admin', 'admin@grnyte.rocks')).regionId
})

afterAll(async () => {
  if (!reachable) return
  await sql`delete from public.favorites where region_fk in ${sql([regionId, otherRegionId])}`
  await sql`delete from public.ascents where region_fk in ${sql([regionId, otherRegionId])}`
  await dropGuidebookRegion(regionId)
  await dropGuidebookRegion(otherRegionId)
})

/** A sector, block, route and ascent in `region`, with a description so a delete goes soft. */
async function tree(region: number, label: string) {
  const { areaId, blockId } = await seedBlock(region, userId, label)
  const [route] = await sql<{ id: number }[]>`
    insert into public.routes (name, block_fk, region_fk, created_by) values (${label}, ${blockId}, ${region}, ${userId})
    returning id`
  const [ascent] = await sql<{ id: number }[]>`
    insert into public.ascents (route_fk, type, region_fk, created_by) values (${route.id}, 'flash', ${region}, ${userId})
    returning id`
  const uuidOf = async (table: string, id: number) =>
    (await sql<{ uuid: string }[]>`select uuid from ${sql(`public.${table}`)} where id = ${id}`)[0].uuid
  return {
    area: { id: areaId, uuid: await uuidOf('areas', areaId) },
    ascent: { id: ascent.id, uuid: await uuidOf('ascents', ascent.id) },
    block: { id: blockId, uuid: await uuidOf('blocks', blockId) },
    route: { id: route.id, uuid: await uuidOf('routes', route.id) },
  }
}

/** When the row was deleted: `gone` once hard-deleted, null while live. */
const deletedAt = async (table: string, id: number) => {
  const [row] = await sql<
    { deleted_at: Date | null }[]
  >`select deleted_at from ${sql(`public.${table}`)} where id = ${id}`
  return row == null ? 'gone' : row.deleted_at
}

describe.skipIf(!reachable)('a row named by its device uuid', () => {
  it('updates an area, block, route and ascent', async () => {
    const rows = await tree(regionId, 'byuuidupdate')
    const answers = [
      await client.push('areas.update', {
        description: '',
        id: rows.area.uuid,
        name: '__by_uuid_area__',
        parentFk: '',
        regionFk: String(regionId),
        was: (await sql<{ name: string }[]>`select name from public.areas where id = ${rows.area.id}`)[0],
      }),
      await client.push('blocks.update', {
        areaId: String(rows.area.id),
        description: '',
        id: rows.block.uuid,
        name: '__by_uuid_block__',
        was: { name: '__byuuidupdate_block__' },
      }),
      await client.push('routes.update', {
        blockId: String(rows.block.id),
        description: '',
        id: rows.route.uuid,
        name: '__by_uuid_route__',
        was: { name: 'byuuidupdate' },
      }),
      await client.push('ascents.update', {
        dateTime: '2026-10-02',
        id: rows.ascent.uuid,
        notes: 'by uuid',
        routeId: String(rows.route.id),
        type: 'flash',
        was: { notes: null },
      }),
    ]

    expect(answers.map(pushRefusal)).toEqual([{}, {}, {}, {}])
    const [{ area, block, notes, route }] = await sql`
      select (select name from public.areas where id = ${rows.area.id}) as area,
             (select name from public.blocks where id = ${rows.block.id}) as block,
             (select name from public.routes where id = ${rows.route.id}) as route,
             (select notes from public.ascents where id = ${rows.ascent.id}) as notes`
    expect({ area, block, notes, route }).toEqual({
      area: '__by_uuid_area__',
      block: '__by_uuid_block__',
      notes: 'by uuid',
      route: '__by_uuid_route__',
    })
  })

  it('deletes and soft-restores each by uuid', async () => {
    const rows = await tree(regionId, 'byuuiddelete')

    // The route keeps its ascent, so its delete is soft and has something to restore.
    expect(pushRefusal(await client.push('routes.delete', { id: rows.route.uuid }))).toEqual({})
    expect(await deletedAt('routes', rows.route.id)).not.toBeNull()
    expect(pushRefusal(await client.push('routes.restore', { mode: 'soft', routeId: rows.route.uuid }))).toEqual({})
    expect(await deletedAt('routes', rows.route.id)).toBeNull()

    expect(pushRefusal(await client.push('ascents.delete', { id: rows.ascent.uuid }))).toEqual({})
    expect(await deletedAt('ascents', rows.ascent.id)).not.toBeNull()

    expect(pushRefusal(await client.push('areas.delete', { id: rows.area.uuid }))).toEqual({})
    expect(await deletedAt('blocks', rows.block.id)).not.toBeNull()
    expect(pushRefusal(await client.push('areas.restore', { areaId: rows.area.uuid, mode: 'soft' }))).toEqual({})
    expect(await deletedAt('areas', rows.area.id)).toBeNull()
  })

  it('answers a restore of a live area, block or route as standing, changing nothing', async () => {
    const rows = await tree(regionId, 'byuuidstanding')
    const order = () => sql`select "order" from public.blocks where area_fk = ${rows.area.id} order by id`
    const before = await order()
    const answers = [
      await client.push('areas.restore', { areaId: rows.area.uuid, mode: 'soft' }),
      await client.push('blocks.restore', { blockId: rows.block.uuid, mode: 'soft' }),
      await client.push('routes.restore', { mode: 'soft', routeId: rows.route.uuid }),
    ]

    expect(answers.map(pushRefusal)).toEqual([{}, {}, {}])
    expect(
      await Promise.all([
        deletedAt('areas', rows.area.id),
        deletedAt('blocks', rows.block.id),
        deletedAt('routes', rows.route.id),
      ]),
    ).toEqual([null, null, null])
    // No sibling shifted around a block that never left.
    expect(await order()).toEqual(before)
  })

  it("refuses another region's uuid, and an unknown one, as not found", async () => {
    const theirs = await tree(otherRegionId, 'byuuidtheirs')
    const unknown = crypto.randomUUID()

    for (const id of [theirs.block.uuid, unknown]) {
      expect(pushRefusal(await client.push('blocks.delete', { id }))).toEqual({ message: 'blocks_notFound' })
    }
    expect(pushRefusal(await client.push('routes.delete', { id: theirs.route.uuid }))).toEqual({
      message: 'routes_notFound',
    })
    expect(await deletedAt('blocks', theirs.block.id)).toBeNull()
  })
})

describe.skipIf(!reachable)('a create carrying a device uuid', () => {
  // An area takes sub-areas only while it holds no blocks, so the area create gets an empty parent.
  const creates = (parent: Awaited<ReturnType<typeof tree>> & { empty: string }) =>
    [
      ['area', 'areas.create', { name: 'byuuidcreatearea', parentFk: parent.empty, regionFk: String(regionId) }],
      ['block', 'blocks.create', { areaId: parent.area.uuid, name: 'byuuidcreateblock' }],
      ['route', 'routes.create', { blockId: parent.block.uuid, name: 'byuuidcreateroute' }],
    ] as const

  const withEmpty = async (label: string) => {
    const [empty] = await sql<{ uuid: string }[]>`
      insert into public.areas (name, region_fk, created_by) values (${label + 'empty'}, ${regionId}, ${userId}) returning uuid`
    return { ...(await tree(regionId, label)), empty: empty.uuid }
  }

  const made = async (kind: string, uuid: string) => {
    const [row] = await sql<{ events: number; rows: number }[]>`
      select (select count(*)::int from ${sql(`public.${kind}s`)} where uuid = ${uuid}) as rows,
             (select count(*)::int from public.events e join ${sql(`public.${kind}s`)} t on t.id = ${sql(`e.${kind}_fk`)}
               where t.uuid = ${uuid} and e.verb = 'create') as events`
    return row
  }

  it('makes one row and one event when sent twice, under a parent named by uuid', async () => {
    const parent = await withEmpty('byuuidcreateparent')
    for (const [kind, name, args] of creates(parent)) {
      const uuid = crypto.randomUUID()
      const first = await client.push(name, { ...args, uuid })
      const again = await client.push(name, { ...args, uuid })

      expect(pushRefusal(first)).toEqual({})
      expect(again.data).toEqual(first.data)
      expect(await made(kind, uuid)).toEqual({ events: 1, rows: 1 })
    }
  })

  it("refuses another member's uuid and a retired one as not found", async () => {
    const parent = await withEmpty('byuuidcreatetaken')
    const member = await seedMember(regionId, 'user@grnyte.rocks')
    const theirs = await tree(regionId, 'byuuidcreatetheirs')
    await sql`update public.areas set created_by = ${member.userId} where id = ${theirs.area.id}`
    await sql`update public.blocks set created_by = ${member.userId} where id = ${theirs.block.id}`
    await sql`update public.routes set created_by = ${member.userId} where id = ${theirs.route.id}`
    const retired = await tree(regionId, 'byuuidcreateretired')
    await sql`delete from public.ascents where id = ${retired.ascent.id}`
    await sql`delete from public.routes where id = ${retired.route.id}`

    for (const [kind, name, args] of creates(parent)) {
      expect(pushRefusal(await client.push(name, { ...args, uuid: theirs[kind].uuid }))).toEqual({
        message: `${kind}s_notFound`,
      })
    }
    expect(
      pushRefusal(await client.push('routes.create', { ...creates(parent)[2][2], uuid: retired.route.uuid })),
    ).toEqual({ message: 'routes_notFound' })
  })

  it("refuses a hard restore claiming another row's retired uuid as not found", async () => {
    const parent = await withEmpty('byuuidrestoreretired')
    const snapshots: Record<string, unknown> = {}
    const uuids: Record<string, string> = {}
    // Two fresh rows of each kind, hard-deleted: one's snapshot then claims the other's uuid.
    for (const round of ['a', 'b']) {
      for (const [kind, name, args] of creates(parent)) {
        const uuid = crypto.randomUUID()
        const made = await client.push(name, { ...args, name: `${args.name}${round}`, uuid })
        const id = (made.data as { id: number }).id
        const deleted = await client.push(`${kind}s.delete`, { id })
        expect(deleted.data).toMatchObject({ mode: 'hard' })
        snapshots[kind] = deleted.data
        if (round === 'a') uuids[kind] = uuid
      }
    }

    for (const [kind] of creates(parent)) {
      const claim = { ...(snapshots[kind] as object), uuid: uuids[kind] }
      expect(pushRefusal(await client.push(`${kind}s.restore`, claim))).toEqual({ message: `${kind}s_notFound` })
    }
  })
})

describe.skipIf(!reachable)('a reference to a row by its device uuid', () => {
  it('logs an ascent on a route and saves a favorite named by uuid', async () => {
    const rows = await tree(regionId, 'byuuidrefs')
    const uuid = crypto.randomUUID()

    const logged = await client.push('ascents.create', {
      dateTime: '2026-10-01',
      routeId: rows.route.uuid,
      type: 'flash',
      uuid,
    })
    const saved = await client.push('favorites.set', {
      entityId: rows.block.uuid,
      entityType: 'block',
      saved: true,
      userId,
    })

    expect([logged, saved].map(pushRefusal)).toEqual([{}, {}])
    expect(await sql`select route_fk from public.ascents where uuid = ${uuid}`).toEqual([{ route_fk: rows.route.id }])
    // Other files save favorites for the same user at the same time.
    expect(
      await sql`select 1 from public.favorites where user_fk = ${userId} and block_fk = ${rows.block.id}`,
    ).toHaveLength(1)
  })
})

describe.skipIf(!reachable)('an edit of a row made offline', () => {
  it("folds into the create's event when it names the create's uuid", async () => {
    const rows = await tree(regionId, 'byuuidfold')
    const uuid = crypto.randomUUID()
    await client.push('routes.create', { blockId: rows.block.uuid, name: 'byuuidfoldroute', uuid })

    const edited = await client.push('routes.update', {
      blockId: String(rows.block.id),
      description: 'Edited offline.',
      id: uuid,
      name: 'byuuidfoldroute',
      was: { description: null },
    })

    expect(pushRefusal(edited)).toEqual({})
    expect(
      await sql`select e.verb from public.events e join public.routes r on r.id = e.route_fk where r.uuid = ${uuid}`,
    ).toEqual([{ verb: 'create' }])
  })
})

describe.skipIf(!reachable)('a delete sent again after its write id expired', () => {
  const deletes = ['area', 'block', 'route'] as const
  const events = async (kind: string, id: number) =>
    (
      await sql<{ n: number }[]>`select count(*)::int as n from public.events
        where ${sql(`${kind}_fk`)} = ${id} and verb in ('delete', 'soft_delete')`
    )[0]?.n

  it('applies once, soft or hard, for the creator', async () => {
    const soft = await tree(regionId, 'byuuidresentsoft')
    // A fresh childless route goes hard and retires its uuid.
    const hard = await tree(regionId, 'byuuidresenthard')
    const fresh = crypto.randomUUID()
    const made = await client.push('routes.create', {
      blockId: hard.block.uuid,
      name: 'byuuidresentfresh',
      uuid: fresh,
    })
    const freshId = (made.data as { id: number }).id

    // Leaf first: a sector's delete takes its blocks with it.
    for (const kind of [...deletes].reverse()) {
      expect(await client.push(`${kind}s.delete`, { id: soft[kind].uuid })).toMatchObject({ data: { mode: 'soft' } })
    }
    expect(await client.push('routes.delete', { id: fresh })).toMatchObject({ data: { mode: 'hard' } })
    const before = await Promise.all(deletes.map((kind) => events(kind, soft[kind].id)))

    for (const kind of deletes) {
      expect(await client.push(`${kind}s.delete`, { id: soft[kind].uuid })).toEqual({})
    }
    expect(await client.push('routes.delete', { id: fresh })).toEqual({})
    expect(await Promise.all(deletes.map((kind) => events(kind, soft[kind].id)))).toEqual(before)
    expect(await deletedAt('routes', freshId)).toBe('gone')
  })

  it('applies an ascent delete once, and refuses it to anyone who may not edit the ascent', async () => {
    // Logged a minute ago, so the delete goes hard and retires its uuid.
    const { ascent } = await tree(regionId, 'byuuidresentascent')
    expect(pushRefusal(await client.push('ascents.delete', { id: ascent.uuid }))).toEqual({})
    expect(await deletedAt('ascents', ascent.id)).toBe('gone')

    expect(await client.push('ascents.delete', { id: ascent.uuid })).toEqual({})

    const outsider = await createThrowawayUser('byuuidresent_ascent_out')
    try {
      expect(pushRefusal(await writeClient(outsider.authId).push('ascents.delete', { id: ascent.uuid }))).toEqual({
        message: 'ascents_notFound',
      })
    } finally {
      await dropThrowawayUser(outsider)
    }
  })

  it('is not found for a non-member, or a member without delete rights', async () => {
    const rows = await tree(regionId, 'byuuidresentgate')
    const fresh = crypto.randomUUID()
    await client.push('routes.create', { blockId: rows.block.uuid, name: 'byuuidresentgatefresh', uuid: fresh })
    await client.push('routes.delete', { id: fresh })
    for (const kind of [...deletes].reverse()) await client.push(`${kind}s.delete`, { id: rows[kind].uuid })

    const outsider = await createThrowawayUser('byuuidresent_out')
    const member = await createThrowawayUser('byuuidresent_member')
    await sql`insert into public.region_members (region_fk, user_fk, auth_user_fk, role, is_active)
      values (${regionId}, ${member.userId}, ${member.authId}, 'region_user', true)`
    try {
      for (const caller of [writeClient(outsider.authId), writeClient(member.authId)]) {
        for (const kind of deletes) {
          expect(pushRefusal(await caller.push(`${kind}s.delete`, { id: rows[kind].uuid }))).toEqual({
            message: `${kind}s_notFound`,
          })
        }
        expect(pushRefusal(await caller.push('routes.delete', { id: fresh }))).toEqual({ message: 'routes_notFound' })
      }
    } finally {
      await sql`delete from public.region_members where user_fk = ${member.userId}`
      await Promise.all([dropThrowawayUser(outsider), dropThrowawayUser(member)])
    }
  })
})
