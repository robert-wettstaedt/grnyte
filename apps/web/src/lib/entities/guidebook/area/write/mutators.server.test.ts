import { dropGuidebookRegion, reachable, seedMember, sql, type SeedUser } from '$lib/infra/db/connection/testDb'
import { seedWriter } from '$lib/infra/remote/harness/testHarness'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// The area mutators' wiring: what each answers and how a refusal arrives. The bodies are
// covered by `areas.server.test.ts` and `softRestore.remote.test.ts`.
const REGION = '__area_mutators_region__'

let member: SeedUser
let regionId: number
let client: Awaited<ReturnType<typeof seedWriter>>['client']

beforeAll(async () => {
  if (!reachable) return
  ;({ client, regionId } = await seedWriter(REGION, 'region_admin'))
  // A mentionable reader: `notificationRecipients` writes only for members.
  member = await seedMember(regionId, 'user@grnyte.rocks')
})

afterAll(async () => {
  if (!reachable) return
  await sql`delete from public.notifications where region_fk = ${regionId}`
  await dropGuidebookRegion(regionId)
})

const create = (name: string) => client.push('areas.create', { name, parentFk: '', regionFk: String(regionId) })
const idOf = (result: { data?: unknown }) => (result.data as undefined | { id: number })?.id

async function areaRow(id: number) {
  const [row] = await sql<{ description: null | string; name: string }[]>`
    select name, description from public.areas where id = ${id}`
  return row
}

async function liveArea(id: number) {
  const [row] = await sql<{ name: string }[]>`select name from public.areas where id = ${id} and deleted_at is null`
  return row
}

async function parkings(areaId: number) {
  const [row] = await sql<{ count: number }[]>`
    select count(*)::int as count from public.geolocations where area_fk = ${areaId}`
  return row.count
}

describe.skipIf(!reachable)('an area edit writes only what it changed', () => {
  it('keeps a field another member changed meanwhile', async () => {
    const id = idOf(await create('__area_was_a__'))!
    await sql`update public.areas set description = 'theirs' where id = ${id}`

    const result = await client.push('areas.update', {
      description: '',
      id: String(id),
      name: '__area_was_b__',
      parentFk: '',
      regionFk: String(regionId),
      was: { name: '__area_was_a__' },
    })

    expect(result.error).toBeUndefined()
    expect(await areaRow(id)).toEqual({ description: 'theirs', name: '__area_was_b__' })
  })

  const update = (id: number, name: string, was?: object, extra: object = {}) =>
    client.push('areas.update', {
      description: '',
      id: String(id),
      name,
      parentFk: '',
      regionFk: String(regionId),
      ...(was == null ? {} : { was }),
      ...extra,
    })

  it('refuses the whole edit when the same field changed meanwhile', async () => {
    const id = idOf(await create('__area_conflict_a__'))!
    await sql`update public.areas set name = '__area_conflict_theirs__' where id = ${id}`

    // fallow-ignore-next-line code-duplication -- each entity's conflict test drives its own mutator
    const result = await update(id, '__area_conflict_mine__', { name: '__area_conflict_a__' }, { description: 'mine' })

    expect(JSON.parse(result.message ?? '{}')).toEqual({ message: 'queued_fieldChanged' })
    // Changed outside the app: no logged change names an author or a time.
    expect(result.details).toEqual({ conflicts: [{ at: null, by: null, field: 'name' }], field: 'name' })
    expect(await areaRow(id)).toEqual({ description: null, name: '__area_conflict_theirs__' })
  })

  // A device opens the form again with its own values, before it has this server's copy of the first save.
  it.each([
    [{ name: ' __area_twice_b__ ' }, { name: '__area_twice_c__' }, { name: '__area_twice_b__' }],
    [{ description: '' }, { description: 'By bike' }, { description: '' }],
  ])('accepts a field saved twice, as the device replaces it: %j', async (first, second, was) => {
    const id = idOf(await create('__area_twice__'))!
    await sql`update public.areas set description = 'Park at the barrier' where id = ${id}`
    const stored = { description: 'Park at the barrier', name: '__area_twice__' }
    const field = Object.keys(first)[0] as keyof typeof stored

    expect((await update(id, '__area_twice__', { [field]: stored[field] }, first)).error).toBeUndefined()
    expect((await update(id, '__area_twice__', was, second)).error).toBeUndefined()

    expect(await areaRow(id)).toMatchObject(second)
  })

  it('refuses an edit without `was` and writes nothing', async () => {
    const id = idOf(await create('__area_nowas_a__'))!

    const result = await update(id, '__area_nowas_b__')

    expect(result.error).toBeDefined()
    expect(await areaRow(id)).toEqual({ description: null, name: '__area_nowas_a__' })
  })

  it('answers a resend whose result is already stored as applied, recording the change once', async () => {
    const id = idOf(await create('__area_resend_a__'))!
    const was = { name: '__area_resend_a__' }

    expect((await update(id, '__area_resend_b__', was)).error).toBeUndefined()
    expect((await update(id, '__area_resend_b__', was)).error).toBeUndefined()

    expect(await areaRow(id)).toEqual({ description: null, name: '__area_resend_b__' })
    const [changes] = await sql<{ count: number }[]>`
      select count(*)::int as count from public.changes c join public.events e on e.id = c.event_fk
      where e.area_fk = ${id} and c.column_name = 'name'`
    expect(changes.count).toBe(1)
  })

  it('refuses a name a sibling area has, naming it, on the name field', async () => {
    await create('__area_sibling__')
    const id = idOf(await create('__area_rename__'))!

    const result = await update(id, '__area_sibling__', { name: '__area_rename__' })

    expect(JSON.parse(result.message ?? '{}')).toMatchObject({
      message: 'areas_nameExists',
      params: { name: '__area_sibling__' },
    })
    expect(result.details).toEqual({ field: 'name' })
  })

  it('saves a description of an area whose stored name a sibling shares, leaving the name unchecked', async () => {
    await create('__area_shared__')
    const id = idOf(await create('__area_shared_b__'))!
    await sql`update public.areas set name = '__area_shared__' where id = ${id}`

    expect((await update(id, '__area_shared__', { description: null }, { description: 'mine' })).error).toBeUndefined()
    expect(await areaRow(id)).toEqual({ description: 'mine', name: '__area_shared__' })
  })

  const mentionsOf = async (id: number) =>
    (
      await sql<{ count: number }[]>`
        select count(*)::int as count from public.notifications where area_fk = ${id} and source_type = 'mention'`
    )[0].count

  it('tells a member the description it changed now mentions', async () => {
    const id = idOf(await create('__area_mention__'))!

    const result = await update(
      id,
      '__area_mention__',
      { description: null },
      { description: `!users:${member.userId}!` },
    )

    expect(result.error).toBeUndefined()
    await expect.poll(() => mentionsOf(id)).toBe(1)
  })

  it('notifies nobody over a description a name-only edit carries along', async () => {
    const id = idOf(await create('__area_quiet__'))!

    const result = await update(
      id,
      '__area_quiet_b__',
      { name: '__area_quiet__' },
      { description: `!users:${member.userId}!` },
    )

    expect(result.error).toBeUndefined()
    expect(await mentionsOf(id)).toBe(0)
  })

  it('refuses a `was` naming a field the edit form cannot change, writing nothing', async () => {
    const id = idOf(await create('__area_forged__'))!

    const result = await update(id, '__area_forged_b__', { name: '__area_forged__', parentFk: 1 })

    expect(result.error).toBeDefined()
    expect(await areaRow(id)).toEqual({ description: null, name: '__area_forged__' })
  })
})

describe.skipIf(!reachable)('area mutators', () => {
  it('creates an area and answers its id', async () => {
    const result = await create('__area_mutators_created__')

    expect(result.error).toBeUndefined()
    expect(await liveArea(idOf(result)!)).toEqual({ name: '__area_mutators_created__' })
  })

  it('refuses a duplicate sibling name on the name field', async () => {
    await create('__area_mutators_twin__')
    const result = await create('__area_mutators_twin__')

    expect(JSON.parse(result.message ?? '{}')).toMatchObject({ message: 'areas_nameExists' })
    expect(result.details).toEqual({ field: 'name' })
  })

  it('deletes a fresh area, answers the snapshot, and restores from it', async () => {
    const id = idOf(await create('__area_mutators_undo__'))!

    const deleted = await client.push('areas.delete', { id })
    expect(deleted.data).toMatchObject({ areaId: id, mode: 'hard' })
    expect(await liveArea(id)).toBeUndefined()

    const restored = await client.push('areas.restore', deleted.data)
    const areaId = (restored.data as undefined | { areaId: number })?.areaId

    expect(await liveArea(areaId!)).toEqual({ name: '__area_mutators_undo__' })
  })

  it('adds a parking, answers its snapshot on removal, and restores it', async () => {
    const areaId = idOf(await create('__area_mutators_parking__'))!
    // Parking belongs to sectors only, a type the area takes from its blocks.
    await sql`update public.areas set type = 'sector' where id = ${areaId}`

    expect(await client.push('areas.addParking', { areaId: String(areaId), lat: '47.1', long: '11.2' })).toEqual({})
    const [{ id }] = await sql<{ id: number }[]>`select id from public.geolocations where area_fk = ${areaId}`

    const removed = await client.push('areas.deleteParking', { id })
    expect(removed.data).toMatchObject({ areaId, lat: 47.1, long: 11.2 })
    expect(await parkings(areaId)).toBe(0)

    expect((await client.push('areas.restoreParking', removed.data)).error).toBeUndefined()
    expect(await parkings(areaId)).toBe(1)
  })

  it('adds a parking to a sector named by its device id', async () => {
    const areaId = idOf(await create('__area_mutators_parking_uuid__'))!
    const [{ uuid }] = await sql<{ uuid: string }[]>`
      update public.areas set type = 'sector' where id = ${areaId} returning uuid`

    expect(await client.push('areas.addParking', { areaId: uuid, lat: '47.1', long: '11.2' })).toEqual({})
    expect(await parkings(areaId)).toBe(1)
  })
})
