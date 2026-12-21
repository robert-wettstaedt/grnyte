/** Who may reach the forecast tables, and what a deleted area or block leaves in them. */
import type { TransactionSql } from 'postgres'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  createThrowawayUser,
  dropGuidebookRegion,
  dropThrowawayUser,
  reachable,
  rolledBack,
  seedBlock,
  seedTwoRegions,
  sql,
  type SeedUser,
} from '../connection/testDb'

type Tx = TransactionSql

const SYNCED = ['forecast_links', 'forecast_records'] as const
const SERVER_ONLY = ['forecast_cells', 'forecast_usage'] as const
const TABLES = [...SYNCED, ...SERVER_ONLY]

let member: SeedUser
let stranger: SeedUser
let region = 0
let otherRegion = 0
let place = { areaId: 0, blockId: 0 }

/** The rest of `tx` runs as `user`, the way the app's caller handle does. */
async function become(tx: Tx, user: SeedUser) {
  const claims = JSON.stringify({ email: user.email, role: 'authenticated', sub: user.authId })
  await tx`select set_config('request.jwt.claims', ${claims}, true)`
  await tx.unsafe('set local role app_writer')
}

const rowsIn = async (tx: Tx, table: string) =>
  (await tx<{ n: number }[]>`select count(*)::int as n from ${tx('public.' + table)} where region_fk = ${region}`)[0].n

const errorCode = (run: Promise<unknown>) =>
  run.then(
    () => 'ok',
    (error: { code?: string }) => error.code,
  )

beforeAll(async () => {
  if (!reachable) return
  ;[member, stranger] = await Promise.all([createThrowawayUser('forecast_in'), createThrowawayUser('forecast_out')])
  ;[region, otherRegion] = await seedTwoRegions(['__forecast_a__', '__forecast_b__'], member, stranger, 'region_admin')
  place = await seedBlock(region, member.userId, 'forecast')
  await sql`
    insert into public.forecast_links (region_fk, area_fk, block_fk, crag_id, recheck_after, fixture)
    values (${region}, ${place.areaId}, null, 1, now(), false), (${region}, null, ${place.blockId}, 1, now(), false)`
  await sql`
    insert into public.forecast_records (region_fk, crag_id, crag_name, date, resolution, refresh_after, fixture)
    values (${region}, 1, 'Crag', '2126-12-21', 'hourly', now(), false)`
  await sql`
    insert into public.forecast_cells (region_fk, cell, recheck_after, fixture) values (${region}, '509:141', now(), false)`
  await sql`
    insert into public.forecast_usage (region_fk, owner_fk, day, requests)
    values (${region}, ${member.userId}, '2126-12-21', 3)`
})

afterAll(async () => {
  if (reachable) {
    await sql`delete from public.forecast_usage where owner_fk = ${member.userId}`
    await dropGuidebookRegion(region)
    await dropGuidebookRegion(otherRegion)
    await Promise.all([dropThrowawayUser(member), dropThrowawayUser(stranger)])
  }
  await sql.end()
})

describe.skipIf(!reachable)('forecast rows', () => {
  it.each(SYNCED)('shows %s to a member of the region and to no one else', (table) =>
    rolledBack(async (tx) => {
      await become(tx, member)
      expect(await rowsIn(tx, table)).toBeGreaterThan(0)
      await become(tx, stranger)
      expect(await rowsIn(tx, table)).toBe(0)
    }),
  )

  it.each(SERVER_ONLY)("shows %s to no one, the region's admin included", (table) =>
    rolledBack(async (tx) => {
      await become(tx, member)
      expect(await rowsIn(tx, table)).toBe(0)
    }),
  )

  it.each(TABLES)("lets no one write %s, the region's admin included", async (table) => {
    for (const write of [
      (tx: Tx) => tx`insert into ${tx('public.' + table)} (region_fk) values (${region})`,
      (tx: Tx) => tx`update ${tx('public.' + table)} set created_at = now() where region_fk = ${region}`,
      (tx: Tx) => tx`delete from ${tx('public.' + table)} where region_fk = ${region}`,
    ]) {
      await rolledBack(async (tx) => {
        await become(tx, member)
        expect(await errorCode(tx.savepoint(write))).toBe('42501')
      })
    }
  })

  it('loses the link of a permanently deleted block or area', () =>
    rolledBack(async (tx) => {
      await tx`delete from public.blocks where id = ${place.blockId}`
      expect(await rowsIn(tx, 'forecast_links')).toBe(1)
      await tx`delete from public.areas where id = ${place.areaId}`
      expect(await rowsIn(tx, 'forecast_links')).toBe(0)
    }))
})
