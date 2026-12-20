/** The device-uuid guards of migration 0159: a hard delete retires a uuid, and only that row's restore takes it back. */
import type { TransactionSql } from 'postgres'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { connect } from '../connection/testAccounts'
import { dropGuidebookRegion, reachable, rolledBack, seedBlock, seedRegion, seedUsers, sql } from '../connection/testDb'

type Tx = TransactionSql
const TABLES = ['areas', 'blocks', 'routes', 'ascents'] as const

let regionId: number
let otherRegionId: number
let userId: number
let authId: string

/** Deletes the tree leaves first, as the region delete does. */
async function dropTree(tx: Tx, rows: Awaited<ReturnType<typeof tree>>) {
  for (const kind of [...TABLES].reverse()) await tx`delete from ${tx(`public.${kind}`)} where id = ${rows[kind].id}`
}

/** One row of each kind under a fresh sector, returned as kind to `{ id, uuid }`. */
async function tree(tx: Tx) {
  const [area] = await tx<{ id: number; uuid: string }[]>`
    insert into public.areas (name, type, region_fk, created_by) values ('a', 'sector', ${regionId}, ${userId})
    returning id, uuid`
  const [block] = await tx<{ id: number; uuid: string }[]>`
    insert into public.blocks (name, area_fk, region_fk, created_by, "order")
    values ('b', ${area.id}, ${regionId}, ${userId}, 0) returning id, uuid`
  const [route] = await tx<{ id: number; uuid: string }[]>`
    insert into public.routes (name, block_fk, region_fk, created_by) values ('r', ${block.id}, ${regionId}, ${userId})
    returning id, uuid`
  const [ascent] = await tx<{ id: number; uuid: string }[]>`
    insert into public.ascents (route_fk, type, region_fk, created_by) values (${route.id}, 'flash', ${regionId}, ${userId})
    returning id, uuid`
  return { areas: area, ascents: ascent, blocks: block, routes: route }
}

const errorCode = async (run: () => Promise<unknown>) =>
  run().then(
    () => 'ok',
    (error: { code?: string }) => error.code,
  )

beforeAll(async () => {
  if (!reachable) return
  const seeded = await seedRegion('__retired_uuids_region__')
  regionId = seeded.regionId
  userId = seeded.user.userId
  authId = seeded.user.authId
  otherRegionId = (await seedRegion('__retired_uuids_other__')).regionId
})

afterAll(async () => {
  if (reachable) {
    await dropGuidebookRegion(regionId)
    await dropGuidebookRegion(otherRegionId)
  }
  await sql.end()
})

describe.skipIf(!reachable)('retired device uuids', () => {
  it('retires the uuid of every hard-deleted area, block, route and ascent, with its serial, region and creator', () =>
    rolledBack(async (tx) => {
      const rows = await tree(tx)
      await dropTree(tx, rows)

      for (const kind of TABLES) {
        const [retired] = await tx`select kind, row_id, region_fk, created_by from public.retired_uuids
          where uuid = ${rows[kind].uuid}`
        expect(retired).toEqual({ created_by: userId, kind, region_fk: regionId, row_id: rows[kind].id })
      }
    }))

  it('refuses a retired uuid to another serial or region, and gives it back to the same row, clearing it', () =>
    rolledBack(async (tx) => {
      const { areas: area } = await tree(tx).then(async (rows) => {
        await dropTree(tx, rows)
        return rows
      })
      const insert = (id: null | number, region: number) =>
        errorCode(() =>
          tx.savepoint(
            (sp) => sp`insert into public.areas (id, uuid, name, type, region_fk, created_by)
              values (coalesce(${id}::int, nextval('public.areas_id_seq')), ${area.uuid}, 'again', 'sector', ${region},
                ${userId})`,
          ),
        )

      expect(await insert(null, regionId)).toBe('GU001')
      expect(await insert(area.id, otherRegionId)).toBe('GU001')
      expect(await insert(area.id, regionId)).toBe('ok')
      expect(await tx`select 1 from public.retired_uuids where uuid = ${area.uuid}`).toHaveLength(0)
    }))

  it('refuses to change a uuid', () =>
    rolledBack(async (tx) => {
      const { routes: route } = await tree(tx)
      const moved = await errorCode(() =>
        tx.savepoint((sp) => sp`update public.routes set uuid = gen_random_uuid() where id = ${route.id}`),
      )
      expect(moved).toBe('GU002')
    }))

  it('makes a create wait for an uncommitted delete of its uuid, then refuses it', async () => {
    const other = connect()
    try {
      const [{ id: areaId, uuid }] = await sql<{ id: number; uuid: string }[]>`
        insert into public.areas (name, type, region_fk, created_by) values ('race', 'sector', ${regionId}, ${userId})
        returning id, uuid`
      let release!: () => void
      const held = new Promise<void>((resolve) => (release = resolve))
      let deleted!: () => void
      const deleting = new Promise<void>((resolve) => (deleted = resolve))

      const deleter = sql.begin(async (tx) => {
        await tx`delete from public.areas where id = ${areaId}`
        deleted()
        await held
      })
      await deleting
      const creator = errorCode(
        () => other`insert into public.areas (uuid, name, type, region_fk, created_by)
          values (${uuid}, 'squat', 'sector', ${regionId}, ${userId})`,
      )
      await new Promise((resolve) => setTimeout(resolve, 200))
      release()
      await deleter

      expect(await creator).toBe('GU001')
    } finally {
      await other.end()
    }
  })

  it('answers who owns a retired uuid only to a member of its region', async () => {
    const { outsider } = await seedUsers({ outsider: 'user@grnyte.rocks' })
    const owner = (auth: string, kind: string, candidate: string) =>
      sql.begin(async (tx) => {
        await tx`select set_config('request.jwt.claims', ${JSON.stringify({ role: 'authenticated', sub: auth })}, true)`
        await tx.unsafe('set local role authenticated')
        return tx`select region_fk, created_by from public.retired_uuid_owner(${kind}, ${candidate})`
      })
    const { blockId } = await seedBlock(regionId, userId, 'retired_owner')
    const [{ uuid }] = await sql<{ uuid: string }[]>`delete from public.blocks where id = ${blockId} returning uuid`

    expect([...(await owner(authId, 'blocks', uuid))]).toEqual([{ created_by: userId, region_fk: regionId }])
    expect([...(await owner(outsider.authId, 'blocks', uuid))]).toEqual([])
    expect([...(await owner(authId, 'areas', uuid))]).toEqual([])
    expect(await errorCode(() => owner(authId, 'regions', uuid))).toBe('22023')
  })

  it('keeps the table and the trigger functions from every caller', async () => {
    for (const fn of ['retire_device_uuid', 'refuse_retired_uuid', 'clear_restored_uuid', 'keep_device_uuid']) {
      const [{ can }] = await sql`select has_function_privilege('authenticated', ${`public.${fn}()`}, 'execute') as can`
      expect(can, fn).toBe(false)
    }
    const [{ can }] =
      await sql`select has_function_privilege('authenticated', 'public.retired_uuid_owner(text, uuid)', 'execute') as can`
    expect(can).toBe(true)

    for (const statement of [
      'select * from public.retired_uuids',
      "insert into public.retired_uuids (uuid, kind, row_id, region_fk) values (gen_random_uuid(), 'areas', 1, 1)",
      'delete from public.retired_uuids',
    ]) {
      const refused = await errorCode(() =>
        rolledBack(async (tx) => {
          await tx.unsafe('set local role authenticated')
          await tx.unsafe(statement)
        }),
      )
      expect(refused, statement).toBe('42501')
    }
  })
})
