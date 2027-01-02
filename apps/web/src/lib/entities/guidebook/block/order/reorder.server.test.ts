import { zero } from '$lib/entities/feed/event/emit/testContext'
/**
 * `blocks.reorder` through the mutate endpoint. The branch worth covering is a submit naming
 * only some of an area's blocks, which the screen posts in good faith (Zero reports ready on a
 * partial snapshot). Both wrong repairs fail silently, in the database.
 *
 * Skipped when DATABASE_URL is unreachable.
 */
import { dropGuidebookRegion, reachable, seedRegion, sql, type SeedUser } from '$lib/infra/db/connection/testDb'
import { getUserPermissions } from '$lib/infra/hooks/auth.server'
import { writeClient } from '$lib/infra/remote/harness/testHarness'
import { queries } from '$lib/sync/zero/query/queries'
import { orderFingerprint } from '@grnyte/shared/entities/device/fingerprint'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const REGION = '__blocks_reorder_region__'

let maintainer: SeedUser
let client: ReturnType<typeof writeClient>
let regionId = 0
let areaId = 0
/** A block in a different area of the same region, for the "not this area" rejection. */
let foreignBlockId = 0

beforeAll(async () => {
  if (!reachable) return

  const seeded = await seedRegion(REGION)
  maintainer = seeded.user
  client = writeClient(maintainer.authId)
  regionId = seeded.regionId

  const [area] = await sql<{ id: number }[]>`
    insert into public.areas (name, type, region_fk, created_by)
    values ('__blocks_reorder_crag__', 'sector', ${regionId}, ${maintainer.userId})
    returning id`
  areaId = area.id

  // Seeded rather than looked up: `where area_fk <> ...` picks up whatever a shared dev database
  // happens to hold, and nothing on a fresh CI one.
  const [other] = await sql<{ id: number }[]>`
    insert into public.areas (name, type, region_fk, created_by)
    values ('__blocks_reorder_other__', 'sector', ${regionId}, ${maintainer.userId})
    returning id`
  const [block] = await sql<{ id: number }[]>`
    insert into public.blocks (name, area_fk, region_fk, created_by, "order")
    values ('outsider', ${other.id}, ${regionId}, ${maintainer.userId}, 0)
    returning id`
  foreignBlockId = block.id
})

afterAll(async () => {
  if (reachable) {
    await dropGuidebookRegion(regionId)
  }
  await sql.end()
})

interface LoggedChange {
  blockFk: null | number
  columnName: string
  newValue: null | string
  oldValue: null | string
}

interface LoggedEvent {
  areaFk: null | number
  changes: LoggedChange[]
  id: number
  verb: string
}

/** One entity's log as the app reads it: `listEvents` scoped to it, under the maintainer's RLS. */
async function log(scope: { id: number; type: 'area' | 'block' }): Promise<LoggedEvent[]> {
  const ctx = { authUserId: maintainer.authId, pageState: await getUserPermissions(maintainer.authId) }
  const query = queries.listEvents.fn({ args: { limit: 100, regionFk: regionId, scope }, ctx })
  return (await zero.run(query as never)) as LoggedEvent[]
}

/** Each moved block's `old -> new` position, by name, as the area's reorder event carries them. */
function moves(event: LoggedEvent, ids: Record<string, number>): Record<string, string> {
  const nameOf = new Map(Object.entries(ids).map(([name, id]) => [id, name]))
  return Object.fromEntries(
    event.changes.map((change) => [nameOf.get(change.blockFk!), `${change.oldValue} -> ${change.newValue}`]),
  )
}

/** A reorder from the order the area is stored in now, as a device that read it there sends it. */
async function reorder(orderedIds: number[], area = areaId) {
  const rows = await sql<{ uuid: string }[]>`
    select uuid from public.blocks where area_fk = ${area} and deleted_at is null order by "order", id`
  const was = orderFingerprint(rows.map((row) => row.uuid))
  return client.push('blocks.reorder', { areaId: area, orderedIds, was })
}
/**
 * Replaces the area's blocks with four rows at the given `order` values, ids ascending in the
 * order `names` lists them. Pass names descending to tell an `id` tie-break from a `name` one:
 * with A, B, C, D the alphabet and the ids run the same way and both pass.
 */
async function seedBlocks(orders = [0, 1, 2, 3], names = ['A', 'B', 'C', 'D']): Promise<Record<string, number>> {
  // An earlier test's reorder would otherwise be open for 15 minutes and absorb this one's.
  await sql`delete from public.events where area_fk = ${areaId}`
  await sql`delete from public.blocks where area_fk = ${areaId}`
  const ids: Record<string, number> = {}
  for (const [index, name] of names.entries()) {
    const [row] = await sql<{ id: number }[]>`
      insert into public.blocks (name, area_fk, region_fk, created_by, "order")
      values (${name}, ${areaId}, ${regionId}, ${maintainer.userId}, ${orders[index]})
      returning id`
    ids[name] = row.id
  }
  return ids
}

/** The area's blocks as stored, top to bottom. */
async function storedNames(): Promise<string[]> {
  const rows = await sql<{ name: string }[]>`
    select name from public.blocks
    where area_fk = ${areaId} and deleted_at is null
    order by "order", id`
  return rows.map((row) => row.name)
}

/** Every `order` in the area, ascending. A correct run is always 0..n-1 with no repeats. */
async function storedOrders(): Promise<number[]> {
  const rows = await sql<{ order: number }[]>`
    select "order" from public.blocks
    where area_fk = ${areaId} and deleted_at is null
    order by "order"`
  return rows.map((row) => row.order)
}

describe.skipIf(!reachable)('blocks.reorder', () => {
  it('refuses a reorder without `was`, before any write', async () => {
    const ids = await seedBlocks()

    const result = await client.push('blocks.reorder', { areaId, orderedIds: [ids.D, ids.C, ids.B, ids.A] })

    expect(result.error).toBeDefined()
    expect(await storedNames()).toEqual(['A', 'B', 'C', 'D'])
  })

  it('writes the submitted sequence and leaves the area contiguous', async () => {
    const ids = await seedBlocks()

    expect(await reorder([ids.D, ids.C, ids.B, ids.A])).toEqual({})

    expect(await storedNames()).toEqual(['D', 'C', 'B', 'A'])
    expect(await storedOrders()).toEqual([0, 1, 2, 3])
  })

  it('leaves a block the submit never named on the slot it had', async () => {
    const ids = await seedBlocks()

    // Only B and C were synced and swapped. A and D are not in the payload and must not move:
    // numbering the submitted ids first wrote C, B, A, D and pushed A from first to third.
    await reorder([ids.C, ids.B])

    expect(await storedNames()).toEqual(['A', 'C', 'B', 'D'])
    expect(await storedOrders()).toEqual([0, 1, 2, 3])
  })

  it('ignores duplicates and ids from outside the area', async () => {
    const ids = await seedBlocks()

    // D twice, a block from another area, and A. [D, A] survives, filling the slots they held.
    await reorder([ids.D, ids.D, foreignBlockId, ids.A])

    expect(await storedNames()).toEqual(['D', 'B', 'C', 'A'])
    expect(await storedOrders()).toEqual([0, 1, 2, 3])
  })

  it('repairs duplicate orders in a fixed sequence', async () => {
    // An area an older partial save left with two blocks on one slot. Without `id` breaking the
    // tie the read order is the plan's to choose, so two saves could disagree.
    const ids = await seedBlocks([1, 1, 2, 3])

    await reorder([])

    expect(await storedNames()).toEqual(['A', 'B', 'C', 'D'])
    expect(await storedOrders()).toEqual([0, 1, 2, 3])
    expect(ids.A).toBeLessThan(ids.B)
  })

  it('breaks a duplicate slot on id, so the repair matches the list the reader was shown', async () => {
    // D and C share slot 0 and the two tie-breaks disagree: `id` says D, `name` says C. The
    // client read spelled `name` until this commit, so screen and handler disagreed here.
    await seedBlocks([0, 0, 1, 2], ['D', 'C', 'B', 'A'])

    await reorder([])

    expect(await storedNames()).toEqual(['D', 'C', 'B', 'A'])
    expect(await storedOrders()).toEqual([0, 1, 2, 3])
  })

  it('leaves the arrangement alone when the reader saves without editing', async () => {
    // Idempotence on a duplicate slot: submit everything unchanged and it collapses to 0..n-1.
    // Deliberately cannot discriminate the tie-break, which is why a reader can never lose their
    // own arrangement to the ordering rule.
    const ids = await seedBlocks([0, 0, 1, 2], ['D', 'C', 'B', 'A'])

    await reorder([ids.D, ids.C, ids.B, ids.A])

    expect(await storedNames()).toEqual(['D', 'C', 'B', 'A'])
    expect(await storedOrders()).toEqual([0, 1, 2, 3])
  })

  it('drops a block the submit never named into its id-order slot, not its name-order one', async () => {
    // Both failures at once: a partial submit leaves the rest on their slots, and which slots
    // those are is the tie-break's answer. Under `name`, D and C come back swapped.
    const ids = await seedBlocks([0, 0, 1, 2], ['D', 'C', 'B', 'A'])

    await reorder([ids.A, ids.B])

    expect(await storedNames()).toEqual(['D', 'C', 'A', 'B'])
    expect(await storedOrders()).toEqual([0, 1, 2, 3])
  })
})

describe.skipIf(!reachable)('blocks.reorder history', () => {
  it('records one area edit naming each moved block, and none it left in place', async () => {
    const ids = await seedBlocks()

    await reorder([ids.C, ids.A, ids.B])

    const events = await log({ id: areaId, type: 'area' })
    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({ areaFk: areaId, verb: 'update' })
    expect(moves(events[0], ids)).toEqual({ A: '0 -> 1', B: '1 -> 2', C: '2 -> 0' })
  })

  it.each([
    ['the same order', (ids: Record<string, number>) => [ids.A, ids.B, ids.C, ids.D]],
    ['an empty submit', () => []],
    ['only ids from elsewhere', () => [foreignBlockId, 999_999_999]],
  ])('records nothing for %s', async (_, submit) => {
    const ids = await seedBlocks()

    await reorder(submit(ids))

    expect(await log({ id: areaId, type: 'area' })).toEqual([])
  })

  it('folds a second reorder into the first, from the original slots to the latest', async () => {
    const ids = await seedBlocks()

    await reorder([ids.B, ids.A])
    await reorder([ids.C, ids.B, ids.A])

    const events = await log({ id: areaId, type: 'area' })
    expect(events).toHaveLength(1)
    // B went 1 -> 0 -> 1, so its row folded back to where it started and dropped out.
    expect(moves(events[0], ids)).toEqual({ A: '0 -> 2', C: '2 -> 0' })
  })

  it('drops the event once every block is back where it started', async () => {
    const ids = await seedBlocks()

    await reorder([ids.B, ids.A])
    await reorder([ids.A, ids.B])

    expect(await log({ id: areaId, type: 'area' })).toEqual([])
  })

  it('drops it too when a block was added between the two saves', async () => {
    const ids = await seedBlocks()

    await reorder([ids.B, ids.A])
    await sql`
      insert into public.blocks (name, area_fk, region_fk, created_by, "order")
      values ('E', ${areaId}, ${regionId}, ${maintainer.userId}, 4)`
    await reorder([ids.A, ids.B])

    expect(await log({ id: areaId, type: 'area' })).toEqual([])
  })

  it('keeps a rename of the area and a reorder as two events', async () => {
    const ids = await seedBlocks()

    await client.push('areas.update', {
      id: String(areaId),
      name: '__blocks_reorder_renamed__',
      parentFk: '',
      regionFk: String(regionId),
      was: { name: '__blocks_reorder_crag__' },
    })
    await reorder([ids.B, ids.A])

    const events = await log({ id: areaId, type: 'area' })
    expect(events).toHaveLength(2)
    expect(events.map((event) => event.changes.some((change) => change.columnName.startsWith('order:')))).toEqual([
      true,
      false,
    ])
  })

  it("does not join the area's own open create", async () => {
    const created = await client.push('areas.create', {
      name: '__blocks_reorder_new__',
      parentFk: '',
      regionFk: String(regionId),
    })
    const newArea = (created.data as { id: number }).id
    const [a, b] = await sql<{ id: number }[]>`
      insert into public.blocks (name, area_fk, region_fk, created_by, "order")
      values ('A', ${newArea}, ${regionId}, ${maintainer.userId}, 0), ('B', ${newArea}, ${regionId}, ${maintainer.userId}, 1)
      returning id`

    await reorder([b.id, a.id], newArea)

    const verbs = (await log({ id: newArea, type: 'area' })).map((event) => event.verb)
    expect(verbs.sort()).toEqual(['create', 'update'])
  })

  it('shows in the log of each block it moved, and not of a block it left alone', async () => {
    const ids = await seedBlocks()

    await reorder([ids.B, ids.A])

    expect(await log({ id: ids.A, type: 'block' })).toHaveLength(1)
    expect(await log({ id: ids.B, type: 'block' })).toHaveLength(1)
    expect(await log({ id: ids.C, type: 'block' })).toEqual([])
  })

  describe('sent from a device queue', () => {
    const uuids = async (ids: number[]) =>
      Promise.all(
        ids.map(async (id) => (await sql<{ uuid: string }[]>`select uuid from public.blocks where id = ${id}`)[0].uuid),
      )
    const areaUuid = async () =>
      (await sql<{ uuid: string }[]>`select uuid from public.areas where id = ${areaId}`)[0].uuid
    const refusal = (result: { message?: string }) => JSON.parse(result.message ?? '{}').message

    it('names the area and its blocks by uuid, proving the order it saw', async () => {
      const ids = await seedBlocks()
      const was = orderFingerprint(await uuids([ids.A, ids.B, ids.C, ids.D]))
      const orderedIds = await uuids([ids.D, ids.C, ids.B, ids.A])

      expect(await client.push('blocks.reorder', { areaId: await areaUuid(), orderedIds, was })).toEqual({})
      expect(await storedNames()).toEqual(['D', 'C', 'B', 'A'])
    })

    it('refuses an order that changed since the device saw it, before any write', async () => {
      const ids = await seedBlocks()
      const was = orderFingerprint(await uuids([ids.B, ids.A, ids.C, ids.D]))

      // A stays first, so a check that any slot matches would wrongly answer it applied.
      const result = await client.push('blocks.reorder', { areaId, orderedIds: [ids.A, ids.D, ids.C, ids.B], was })

      expect(refusal(result)).toBe('blocks_orderChanged')
      expect(await storedNames()).toEqual(['A', 'B', 'C', 'D'])
    })

    it('answers a reorder the stored order already holds, whatever it saw', async () => {
      const ids = await seedBlocks()

      const result = await client.push('blocks.reorder', { areaId, orderedIds: [ids.A, ids.B, ids.C, ids.D], was: 'x' })

      expect(result).toEqual({})
    })
  })
})
