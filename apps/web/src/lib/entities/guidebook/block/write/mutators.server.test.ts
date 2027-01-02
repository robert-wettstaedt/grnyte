import { dropGuidebookRegion, reachable, seedRegion, sql } from '$lib/infra/db/connection/testDb'
import { seedWriter } from '$lib/infra/remote/harness/testHarness'
import { orderFingerprint } from '@grnyte/shared/entities/device/fingerprint'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// The block mutators' wiring: what each answers and how a refusal arrives. The bodies are
// covered by `blocks.server.test.ts`, `pinStale.server.test.ts` and `reorder.server.test.ts`.
const REGION = '__block_mutators_region__'

let regionId: number
let areaId: number
let client: Awaited<ReturnType<typeof seedWriter>>['client']

beforeAll(async () => {
  if (!reachable) return
  const seeded = await seedWriter(REGION, 'region_admin')
  ;({ client, regionId } = seeded)
  const [area] = await sql<{ id: number }[]>`
    insert into public.areas (name, type, region_fk, created_by)
    values ('__block_mutators_sector__', 'sector', ${regionId}, ${seeded.user.userId}) returning id`
  areaId = area.id
})

afterAll(async () => {
  if (!reachable) return
  await dropGuidebookRegion(regionId)
})

const create = (name: string) => client.push('blocks.create', { areaId: String(areaId), name })
const idOf = (result: { data?: unknown }) => (result.data as undefined | { id: number })?.id

async function stored(id: number) {
  const [row] = await sql<{ geolocation_fk: null | number; name: string; order: number }[]>`
    select name, geolocation_fk, "order" from public.blocks where id = ${id} and deleted_at is null`
  return row
}

describe.skipIf(!reachable)('block mutators', () => {
  it('creates a block and answers its id', async () => {
    const result = await create('__block_mutators_created__')

    expect(result.error).toBeUndefined()
    expect((await stored(idOf(result)!))?.name).toBe('__block_mutators_created__')
  })

  it('refuses a duplicate name on the name field', async () => {
    await create('__block_mutators_twin__')
    const result = await create('__block_mutators_twin__')

    expect(JSON.parse(result.message ?? '{}')).toMatchObject({ message: 'blocks_nameExists' })
    expect(result.details).toEqual({ field: 'name' })
  })

  it('refuses an edit without `was` and writes nothing', async () => {
    const id = idOf(await create('__block_mutators_nowas__'))!
    const result = await client.push('blocks.update', {
      areaId: String(areaId),
      id: String(id),
      name: '__block_nowas_b__',
    })

    expect(result.error).toBeDefined()
    expect((await stored(id))?.name).toBe('__block_mutators_nowas__')
  })

  it('sets a pin, after which a photo estimate changes nothing', async () => {
    const id = idOf(await create('__block_mutators_pin__'))!

    expect(await client.push('blocks.setGeolocation', { id, lat: 47.1, long: 11.2, was: null })).toEqual({})
    const pinned = (await stored(id))?.geolocation_fk

    expect(pinned).toBeTypeOf('number')
    expect(await client.push('blocks.estimateGeolocation', { id, lat: 1, long: 1 })).toEqual({})
    expect((await stored(id))?.geolocation_fk).toBe(pinned)
  })

  it('still answers the deprecated location mutator names', async () => {
    const id = idOf(await create('__block_mutators_pin_old__'))!

    expect(await client.push('blocks.setLocation', { id, lat: 47.1, long: 11.2, was: null })).toEqual({})
    expect(await client.push('blocks.estimateLocation', { id, lat: 1, long: 1 })).toEqual({})
    expect((await stored(id))?.geolocation_fk).toBeTypeOf('number')
  })

  it('moves a pin named by the device id, and refuses a block of another region so named', async () => {
    const uuid = crypto.randomUUID()
    const id = idOf(
      await client.push('blocks.create', { areaId: String(areaId), name: '__block_mutators_uuid__', uuid }),
    )!
    const elsewhere = await seedRegion(`${REGION}_other`, 'region_admin', 'user@grnyte.rocks')
    const [other] = await sql<{ uuid: string }[]>`
      with sector as (
        insert into public.areas (name, type, region_fk, created_by)
        values ('__block_mutators_elsewhere__', 'sector', ${elsewhere.regionId}, ${elsewhere.user.userId}) returning *)
      insert into public.blocks (area_fk, name, "order", region_fk, created_by)
      select id, name, 0, region_fk, created_by from sector returning uuid`

    expect(await client.push('blocks.setGeolocation', { id: uuid, lat: 47.2, long: 11.3, was: null })).toEqual({})
    expect((await stored(id))?.geolocation_fk).toBeTypeOf('number')
    const refused = await client.push('blocks.setGeolocation', { id: other.uuid, lat: 47.2, long: 11.3, was: null })
    expect(JSON.parse(refused.message ?? '{}')).toMatchObject({ message: 'blocks_notFound' })
    await dropGuidebookRegion(elsewhere.regionId)
  })

  it('saves an edit that names the loaded pin', async () => {
    const id = idOf(await create('__block_mutators_edit__'))!
    const result = await client.push('blocks.update', {
      areaId: String(areaId),
      id: String(id),
      name: '__block_mutators_edited__',
      was: { name: '__block_mutators_edit__' },
    })

    expect(result).toEqual({})
    expect((await stored(id))?.name).toBe('__block_mutators_edited__')
  })

  it('reorders the area', async () => {
    const first = idOf(await create('__block_mutators_order_a__'))!
    const second = idOf(await create('__block_mutators_order_b__'))!

    const rows = await sql<{ uuid: string }[]>`
      select uuid from public.blocks where area_fk = ${areaId} and deleted_at is null order by "order", id`
    const was = orderFingerprint(rows.map((row) => row.uuid))

    expect(await client.push('blocks.reorder', { areaId, orderedIds: [second, first], was })).toEqual({})
    expect((await stored(second))!.order).toBeLessThan((await stored(first))!.order)
  })

  it('deletes a fresh block, answers the snapshot, and restores from it', async () => {
    const id = idOf(await create('__block_mutators_undo__'))!

    const deleted = await client.push('blocks.delete', { id })
    expect(deleted.data).toMatchObject({ blockId: id, mode: 'hard' })
    expect(await stored(id)).toBeUndefined()

    const restored = await client.push('blocks.restore', deleted.data)
    const blockId = (restored.data as undefined | { blockId: number })?.blockId

    expect((await stored(blockId!))?.name).toBe('__block_mutators_undo__')
  })
})
