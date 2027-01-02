import { dropGuidebookRegion, reachable, seedBlock, sql, type SeedUser } from '$lib/infra/db/connection/testDb'
import { seedWriter } from '$lib/infra/remote/harness/testHarness'
import { orderFingerprint } from '@grnyte/shared/entities/device/fingerprint'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

// The topo mutators' wiring: what each answers and how a refusal arrives. The guards are
// covered by `topos.server.test.ts` and `lines.server.test.ts`.
const REGION = '__topo_mutators_region__'
const PATH = 'M0.1,0.9 L0.5,0.1'

let user: SeedUser
let regionId: number
let blockId: number
let routeId: number
let client: Awaited<ReturnType<typeof seedWriter>>['client']

beforeAll(async () => {
  if (!reachable) return
  ;({ client, regionId, user } = await seedWriter(REGION))
  ;({ blockId } = await seedBlock(regionId, user.userId, 'topo_mutators'))
  const [route] = await sql<{ id: number }[]>`
    insert into public.routes (name, block_fk, region_fk, created_by)
    values ('__topo_mutators_route__', ${blockId}, ${regionId}, ${user.userId}) returning id`
  routeId = route.id
})

beforeEach(async () => {
  if (!reachable) return
  await sql`delete from public.topo_routes where region_fk = ${regionId}`
  await sql`delete from public.topos where region_fk = ${regionId}`
})

afterAll(async () => {
  if (!reachable) return
  await dropGuidebookRegion(regionId)
})

/** A block image with no stored bytes, so a delete or replace has nothing to tear down. */
async function blockImage() {
  const [file] = await sql<{ id: string }[]>`
    insert into public.files (id, path, region_fk, created_by, block_fk)
    values (gen_random_uuid()::text, '', ${regionId}, ${user.userId}, ${blockId}) returning id`
  return file.id
}

async function topo() {
  const result = await client.push('topos.create', { blockId, fileId: await blockImage() })
  return (result.data as { id: number }).id
}

const messageOf = (result: { message?: string }) => JSON.parse(result.message ?? '{}').message

describe.skipIf(!reachable)('topo mutators', () => {
  it('creates a topo on the block s image and answers its id', async () => {
    const fileId = await blockImage()
    const result = await client.push('topos.create', { blockId, fileId })
    const id = (result.data as undefined | { id: number })?.id

    const [stored] = await sql<{ file_fk: string }[]>`select file_fk from public.topos where id = ${id ?? -1}`
    expect(stored?.file_fk).toBe(fileId)
  })

  it('refuses a second topo on one image', async () => {
    const fileId = await blockImage()
    await client.push('topos.create', { blockId, fileId })

    expect(messageOf(await client.push('topos.create', { blockId, fileId }))).toBe('topos_alreadyTopo')
  })

  it('replaces the image and deletes the topo', async () => {
    const id = await topo()
    const fileId = await blockImage()

    expect((await client.push('topos.replaceImage', { fileId, topoId: id })).data).toEqual({ id })
    expect(await client.push('topos.delete', { id })).toEqual({})
    expect(await sql`select 1 from public.topos where id = ${id}`).toHaveLength(0)
  })

  it('reorders by the block s uuid, proving the order it saw, ties read by id', async () => {
    await sql`delete from public.topos where block_fk = ${blockId}`
    const first = await topo()
    const second = await topo()
    const third = await topo()
    await sql`update public.topos set "order" = 0 where block_fk = ${blockId}`
    const [{ uuid }] = await sql<{ uuid: string }[]>`select uuid from public.blocks where id = ${blockId}`
    // The first stays in place, so a check that any slot matches would answer the stale one applied.
    const push = (was: number[]) =>
      client.push('topos.reorder', { blockId: uuid, orderedIds: [first, third, second], was: orderFingerprint(was) })

    const stale = await push([first, third, second])
    const fresh = await push([first, second, third])
    const events = () => sql`select id, created_at from public.events where block_fk = ${blockId} order by id`
    const before = await events()
    const resend = await push([first, second, third])

    expect(await events()).toEqual(before)

    expect(messageOf(stale)).toBe('topos_orderChanged')
    expect([fresh, resend]).toEqual([{}, {}])
    const rows = await sql<{ id: number }[]>`select id from public.topos where block_fk = ${blockId} order by "order"`
    expect(rows.map((row) => row.id)).toEqual([first, third, second])
  })

  it('saves a line off its `was`, and refuses one changed since', async () => {
    const id = await topo()
    const draw = (was: null | string, path = PATH) => ({
      changes: [{ line: { path, topType: 'top' }, routeFk: routeId, was: was && { path: was, topType: 'top' } }],
      topoId: id,
    })

    expect(await client.push('topos.saveLines', draw(null))).toEqual({})
    expect(await sql`select 1 from public.topo_routes where topo_fk = ${id}`).toHaveLength(1)

    const changed = await client.push('topos.saveLines', draw('M0.9,0.9 L0.8,0.1', 'M0.2,0.9 L0.3,0.1'))
    expect(messageOf(changed)).toBe('queued_fieldChanged')
  })

  it.each([
    ['with a number no photo can hold', `M0.1,0.9 L${'9'.repeat(40)},0.1`],
    ['longer than any real one', `M0.1,0.9${' L0.5,0.1'.repeat(300)}`],
    ['of nothing but spaces', ' '.repeat(3000)],
  ])('refuses a line %s', async (_, path) => {
    const id = await topo()

    const refused = await client.push('topos.saveLines', {
      changes: [{ line: { path, topType: 'top' }, routeFk: routeId, was: null }],
      topoId: id,
    })

    expect(refused).toMatchObject({ error: 'app' })
    expect(await sql`select 1 from public.topo_routes where topo_fk = ${id}`).toHaveLength(0)
  })
})
