/**
 * `blocks.create` / `blocks.update` through the mutate endpoint, in a real RLS transaction, as a
 * real member. What these cover is the description column and the fan-out that hangs off it:
 *
 * - it is stored as typed, and an empty one is stored as NULL rather than '', so `description IS
 *   NULL` means "not set" and the render guards do not have to know about two empties;
 * - a `!users:id!` mention in it writes an inbox row pointed at the BLOCK;
 * - re-saving a body that already carried that mention writes nothing. That last one is the branch
 *   that fails silently: drop `previousBody` from the `notifyMentions` call and every save
 *   re-notifies everybody the description names, which no screen would show and no type would catch.
 *
 * Skipped when DATABASE_URL is unreachable, like every other DB-backed suite here.
 */
import { reachable, seedUsers, sql, type SeedUser } from '$lib/infra/db/connection/testDb'
import { pushRefusal, writeClient } from '$lib/infra/remote/harness/testHarness'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

const REGION = '__blocks_remote_region__'
const BLOCK = '__blocks_remote_block__'
/** The create test's own block, so it does not double as the fixture the edit tests read. */
const CREATED = '__blocks_remote_created__'

let maintainer: SeedUser
let client: ReturnType<typeof writeClient>
/** The second writer of a race: one client's pushes serialise on its own bookkeeping row. */
let rival: ReturnType<typeof writeClient>
let member: SeedUser
let second: SeedUser
let regionId = 0
let sectorId = 0
let blockId = 0

/** The mentions the description carries. `!users:id!` is what the editor stores. */
let mention = ''
let secondMention = ''

/**
 * By region NAME, not by the id this run holds: a run killed before `afterAll` leaves rows behind,
 * and the fixture below resolves its block by name.
 */
async function removeFixtures() {
  const inRegion = sql`(select id from public.regions where name = ${REGION})`
  // Order is the FK graph: notifications and events point at the block and the region, blocks
  // point at the area, and everything points at the region.
  await sql`delete from public.notifications where region_fk in ${inRegion}`
  await sql`delete from public.events where region_fk in ${inRegion}`
  // A pin points at its block and back, so the block's link goes first.
  await sql`update public.blocks set geolocation_fk = null where region_fk in ${inRegion}`
  await sql`delete from public.geolocations where region_fk in ${inRegion}`
  await sql`delete from public.blocks where region_fk in ${inRegion}`
  await sql`delete from public.areas where region_fk in ${inRegion}`
  await sql`delete from public.region_members where region_fk in ${inRegion}`
  await sql`delete from public.regions where name = ${REGION}`
}

beforeAll(async () => {
  if (!reachable) return

  await removeFixtures()

  const users = await seedUsers({
    maintainer: 'maintainer@grnyte.rocks',
    member: 'user@grnyte.rocks',
    // A second mentionable person, so the update case can add a name rather than only repeat one.
    second: 'anon@grnyte.rocks',
  })
  maintainer = users.maintainer
  client = writeClient(maintainer.authId)
  rival = writeClient(maintainer.authId)
  member = users.member
  second = users.second
  mention = `!users:${member.userId}!`
  secondMention = `!users:${second.userId}!`

  const [region] = await sql<{ id: number }[]>`
    insert into public.regions (name, created_by) values (${REGION}, ${maintainer.userId})
    returning id`
  regionId = region.id

  // Both of them in the region: `notificationRecipients` only writes for members who can read it,
  // so a mentioned non-member would make the assertion below pass for the wrong reason.
  for (const [user, role] of [
    [maintainer, 'region_maintainer'],
    [member, 'region_user'],
    [second, 'region_user'],
  ] as const) {
    await sql`
      insert into public.region_members (region_fk, user_fk, auth_user_fk, role, is_active)
      values (${regionId}, ${user.userId}, ${user.authId}, ${role}, true)
      on conflict do nothing`
  }

  const [sector] = await sql<{ id: number }[]>`
    insert into public.areas (name, type, region_fk, created_by)
    values ('__blocks_remote_crag__', 'sector', ${regionId}, ${maintainer.userId})
    returning id`
  sectorId = sector.id

  // The block the edit tests act on. Seeded through the handler rather than left behind by the
  // create test, which made everything after it pass only in file order.
  await client.push('blocks.create', { areaId: String(sectorId), description: '', name: BLOCK })
  ;[{ id: blockId }] = await sql<{ id: number }[]>`
    select id from public.blocks where name = ${BLOCK} and region_fk = ${regionId}`
})

/** Each test asserts over the whole region's mention rows, so each starts from none of them. */
beforeEach(async () => {
  if (reachable) await sql`delete from public.notifications where region_fk = ${regionId}`
})

afterAll(async () => {
  if (reachable) {
    await removeFixtures()
  }
  await sql.end()
})

const storedDescription = async () =>
  (await sql<{ description: null | string }[]>`select description from public.blocks where id = ${blockId}`).at(0)
    ?.description

const mentionRows = () =>
  sql<{ blockFk: null | number; userFk: null | number }[]>`
    select block_fk as "blockFk", user_fk as "userFk"
    from public.notifications
    where region_fk = ${regionId} and source_type = 'mention'`

describe.skipIf(!reachable)('block descriptions', () => {
  it('stores the description a create submits, and tells the person it mentions', async () => {
    // Strings, because `blockActionSchema` builds on `stringToInt`, a codec over `z.string()`:
    // this is the shape a real `<form>` submits.
    await client.push('blocks.create', {
      areaId: String(sectorId),
      description: `Flat landing, out of the sun by three. Ask ${mention}.`,
      name: CREATED,
    })

    const [row] = await sql<{ description: null | string; id: number }[]>`
      select id, description from public.blocks where name = ${CREATED} and region_fk = ${regionId}`

    expect(row.description).toBe(`Flat landing, out of the sun by three. Ask ${mention}.`)
    expect(await mentionRows()).toEqual([{ blockFk: row.id, userFk: member.userId }])
  })

  it('notifies only the mention a save ADDS, not the one the description already had', async () => {
    // Two things at once, deliberately. A save carrying the old mention plus a new one must write a
    // row for the new person and none for the old: asserting an empty set instead would pass with
    // the whole `notifyMentions` call deleted, which is the opposite of what this is guarding.
    //
    // The prior body is written here rather than inherited from the create test.
    await client.push('blocks.update', {
      areaId: String(sectorId),
      description: `Flat landing, out of the sun by three. Ask ${mention}.`,
      id: String(blockId),
      name: BLOCK,
      was: { description: await storedDescription() },
    })

    // That seeding save's row is dropped because the unique index would collapse a second write to
    // the same person anyway, and that would hide a missing `previousBody` rather than expose it.
    await sql`delete from public.notifications where region_fk = ${regionId}`

    await client.push('blocks.update', {
      areaId: String(sectorId),
      description: `Flat landing, out of the sun by three. Ask ${mention} or ${secondMention}.`,
      id: String(blockId),
      name: BLOCK,
      was: { description: await storedDescription() },
    })

    expect(await mentionRows()).toEqual([{ blockFk: blockId, userFk: second.userId }])
  })

  it('stores a cleared description as NULL, not as an empty string', async () => {
    await client.push('blocks.update', {
      areaId: String(sectorId),
      description: '',
      id: String(blockId),
      name: BLOCK,
      was: { description: await storedDescription() },
    })

    expect(await storedDescription()).toBeNull()
  })
})

describe.skipIf(!reachable)('block pins', () => {
  it('creates a block with a pin linked both ways, in the block region', async () => {
    const name = '__blocks_remote_pinned__'
    await client.push('blocks.create', {
      areaId: String(sectorId),
      description: '',
      estimated: 'true',
      lat: '49.5',
      long: '11.5',
      name,
    })

    const [row] = await sql<
      { blockFk: null | number; blockId: number; estimated: boolean; geoId: null | number; pinRegion: number }[]
    >`
      select b.id as "blockId", b.geolocation_fk as "geoId", g.block_fk as "blockFk", g.estimated,
             g.region_fk as "pinRegion"
      from public.blocks b left join public.geolocations g on g.id = b.geolocation_fk
      where b.name = ${name} and b.region_fk = ${regionId}`
    expect(row.geoId).not.toBeNull()
    expect(row).toMatchObject({ blockFk: row.blockId, estimated: true, pinRegion: regionId })
  })

  // Both saves start from "no pin", so both carry the same `was`. Unlocked, both attached a pin
  // and the block kept only the second, orphaning the first.
  it('keeps one pin when two saves place the first pin at once', async () => {
    const name = '__blocks_remote_race__'
    await client.push('blocks.create', { areaId: String(sectorId), description: '', name })
    const [{ id }] = await sql<{ id: number }[]>`
      select id from public.blocks where name = ${name} and region_fk = ${regionId}`

    const save = (by: typeof client, lat: string) =>
      by.push('blocks.update', {
        areaId: String(sectorId),
        description: '',
        id: String(id),
        lat,
        long: '11.5',
        name,
        was: { pin: null },
      })
    const results = await Promise.all([save(client, '49.1'), save(rival, '49.2')])

    // One lands and the loser is refused for the pin it never saw, so both reached the pin.
    expect(results.map((result) => pushRefusal(result).message).sort()).toEqual(['queued_fieldChanged', undefined])

    expect(await pinIds(id)).toEqual(await linkedPin(id))
  })

  // The photo backfill is a second writer of a first pin; it loads the block under the same lock.
  it('keeps one pin when a photo estimate races a save placing the first pin', async () => {
    const name = '__blocks_remote_race_estimate__'
    await client.push('blocks.create', { areaId: String(sectorId), description: '', name })
    const [{ id }] = await sql<{ id: number }[]>`
      select id from public.blocks where name = ${name} and region_fk = ${regionId}`

    const [saved, estimated] = await Promise.all([
      client.push('blocks.update', {
        areaId: String(sectorId),
        description: '',
        id: String(id),
        lat: '49.1',
        long: '11.5',
        name,
        was: { pin: null },
      }),
      rival.push('blocks.estimateGeolocation', { id, lat: 49.2, long: 11.5 }),
    ])

    // The estimate is never refused; the save is, only when the estimate placed its pin first.
    expect(estimated).toEqual({})
    expect([undefined, 'queued_fieldChanged']).toContain(pushRefusal(saved).message)

    expect(await pinIds(id)).toEqual(await linkedPin(id))
  })
})

const pinIds = async (blockId: number) =>
  (await sql<{ id: number }[]>`select id from public.geolocations where block_fk = ${blockId}`).map((pin) => pin.id)

const linkedPin = async (blockId: number) =>
  (
    await sql<{ geoId: null | number }[]>`select geolocation_fk as "geoId" from public.blocks where id = ${blockId}`
  ).map((row) => row.geoId)

const blockRow = async (id: number) =>
  (
    await sql<{ description: null | string; lat: null | number; name: string }[]>`
      select b.name, b.description, g.lat from public.blocks b
      left join public.geolocations g on g.id = b.geolocation_fk where b.id = ${id}`
  )[0]

describe.skipIf(!reachable)('a block edit writes only what it changed', () => {
  const pinned = async (name: string) => {
    await client.push('blocks.create', { areaId: String(sectorId), description: '', lat: '49.1', long: '11.5', name })
    const [{ id }] = await sql<{ id: number }[]>`
      select id from public.blocks where name = ${name} and region_fk = ${regionId}`
    return id
  }
  const moveTo = (id: number, lat: number) =>
    sql`update public.geolocations set lat = ${lat} where id = (select geolocation_fk from public.blocks where id = ${id})`
  const seeded = { estimated: false, lat: 49.1, long: 11.5 }
  const update = (id: number, name: string, was: object, value: object = {}) =>
    client.push('blocks.update', {
      areaId: String(sectorId),
      description: '',
      id: String(id),
      lat: '49.1',
      long: '11.5',
      name,
      was,
      ...value,
    })

  it('keeps the pin and description another member changed meanwhile on a name-only edit', async () => {
    const id = await pinned('__block_was_a__')
    await moveTo(id, 49.3)
    await sql`update public.blocks set description = 'theirs' where id = ${id}`

    expect(pushRefusal(await update(id, '__block_was_b__', { name: '__block_was_a__' })).message).toBeUndefined()
    expect(await blockRow(id)).toEqual({ description: 'theirs', lat: 49.3, name: '__block_was_b__' })
  })

  it('refuses the whole edit when the same field changed meanwhile', async () => {
    const id = await pinned('__block_conflict_a__')
    await sql`update public.blocks set name = '__block_conflict_theirs__' where id = ${id}`

    const result = await update(
      id,
      '__block_conflict_mine__',
      { name: '__block_conflict_a__' },
      { description: 'mine' },
    )

    expect(pushRefusal(result)).toEqual({ message: 'queued_fieldChanged' })
    expect(result.details).toEqual({ conflicts: [{ at: null, by: null, field: 'name' }], field: 'name' })
    expect(await blockRow(id)).toEqual({ description: null, lat: 49.1, name: '__block_conflict_theirs__' })
  })

  it('lists a conflicting name and a conflicting pin together', async () => {
    const id = await pinned('__block_both__')
    await sql`update public.blocks set name = '__block_both_theirs__' where id = ${id}`
    await moveTo(id, 49.3)

    const result = await update(id, '__block_both_mine__', { name: '__block_both__', pin: seeded }, { lat: '49.2' })

    expect(result.details).toEqual({
      conflicts: [
        { at: null, by: null, field: 'name' },
        { at: null, by: null, field: 'pin' },
      ],
      field: 'name',
    })
  })

  it('refuses a `was` naming the area, writing nothing', async () => {
    const id = await pinned('__block_forged__')

    const result = await update(id, '__block_forged_b__', { areaId: String(sectorId), name: '__block_forged__' })

    expect(result.error).toBeDefined()
    expect((await blockRow(id)).name).toBe('__block_forged__')
  })

  it('refuses a pin edit when someone else moved the pin, and keeps theirs', async () => {
    const id = await pinned('__block_pin_moved__')
    await moveTo(id, 49.3)

    const result = await update(id, '__block_pin_moved__', { pin: seeded }, { lat: '49.2' })

    expect(pushRefusal(result).message).toBe('queued_fieldChanged')
    expect(result.details).toEqual({ conflicts: [{ at: null, by: null, field: 'pin' }], field: 'pin' })
    expect((await blockRow(id)).lat).toBe(49.3)
  })

  it('answers a pin edit already stored as applied', async () => {
    const id = await pinned('__block_pin_done__')
    await moveTo(id, 49.2)

    const result = await update(id, '__block_pin_done__', { pin: seeded }, { lat: '49.2' })

    expect(pushRefusal(result).message).toBeUndefined()
    expect(await pinIds(id)).toEqual(await linkedPin(id))
    const [changes] = await sql<{ count: number }[]>`
      select count(*)::int as count from public.changes c join public.events e on e.id = c.event_fk
      where e.block_fk = ${id} and c.column_name = 'location'`
    expect(changes.count).toBe(0)
  })

  it('moves the pin it changed and logs where the block was and is', async () => {
    const id = await pinned('__block_pin_move__')

    const result = await update(id, '__block_pin_move__', { pin: seeded }, { lat: '49.2' })

    expect(pushRefusal(result).message).toBeUndefined()
    expect((await blockRow(id)).lat).toBe(49.2)
    expect(await pinIds(id)).toEqual(await linkedPin(id))
    const [change] = await sql<{ new_value: string; old_value: string }[]>`
      select c.old_value, c.new_value from public.changes c join public.events e on e.id = c.event_fk
      where e.block_fk = ${id} and c.column_name = 'location'`
    expect(change.old_value).toContain('49.1')
    expect(change.new_value).toContain('49.2')
  })

  const locationChange = async (id: number) =>
    (
      await sql<{ new_value: null | string; old_value: null | string }[]>`
        select c.old_value, c.new_value from public.changes c join public.events e on e.id = c.event_fk
        where e.block_fk = ${id} and c.column_name = 'location'`
    )[0]

  const precise = { estimated: false, lat: 50.123456789, long: 8.5 }
  // A device opens the form again with its own values, before it has this server's copy of the first save.
  it.each([
    ['name', { name: ' __block_twice_b__ ' }, '__block_twice_b__', { name: '__block_twice_c__' }],
    ['description', { description: '' }, '', { description: 'Pads!' }],
    ['pin', { lat: '50.123456789', long: '8.5' }, precise, { lat: '', long: '' }],
    ['pin', { lat: '', long: '' }, null, { lat: '49.2' }],
  ])('accepts a %s saved twice, as the device replaces it: %j', async (field, first, was, second) => {
    const id = await pinned('__block_twice__')
    await sql`update public.blocks set description = 'Bad landing' where id = ${id}`
    const stored: Record<string, unknown> = { description: 'Bad landing', name: '__block_twice__', pin: seeded }

    const replaced = { [field]: stored[field] }
    expect(pushRefusal(await update(id, '__block_twice__', replaced, first)).message).toBeUndefined()
    expect(pushRefusal(await update(id, '__block_twice__', { [field]: was }, second)).message).toBeUndefined()

    const end: Record<string, unknown> = { ...second }
    delete end.long
    const { description, lat, name } = await blockRow(id)
    expect({ description, lat: String(lat ?? ''), name }).toMatchObject(end)
    await sql`update public.blocks set name = ${`__block_twice_${id}__`} where id = ${id}`
  })

  it('removes the pin it cleared and logs where the block was', async () => {
    const id = await pinned('__block_pin_drop__')

    const result = await update(id, '__block_pin_drop__', { pin: seeded }, { lat: '', long: '' })

    expect(pushRefusal(result).message).toBeUndefined()
    expect(await linkedPin(id)).toEqual([null])
    const change = await locationChange(id)
    expect(change.old_value).toContain('49.1')
    expect(change.new_value).toBeNull()
  })

  it('leaves the row untouched when a save changes nothing, so no device receives it again', async () => {
    const id = await pinned('__block_noop__')
    const version = () => sql<{ xmin: string }[]>`select xmin::text from public.blocks where id = ${id}`
    const before = await version()

    expect(pushRefusal(await update(id, '__block_noop__', {})).message).toBeUndefined()
    expect(await version()).toEqual(before)
  })

  it('answers a name edit already stored as applied, recording the change once', async () => {
    const id = await pinned('__block_resend_a__')
    const was = { name: '__block_resend_a__' }

    expect(pushRefusal(await update(id, '__block_resend_b__', was)).message).toBeUndefined()
    expect(pushRefusal(await update(id, '__block_resend_b__', was)).message).toBeUndefined()

    const [changes] = await sql<{ count: number }[]>`
      select count(*)::int as count from public.changes c join public.events e on e.id = c.event_fk
      where e.block_fk = ${id} and c.column_name = 'name'`
    expect(changes.count).toBe(1)
  })

  it('clears a name beside a nameless sibling, which renders by its order', async () => {
    const nameless = await pinned('__block_nameless__')
    await sql`update public.blocks set name = '' where id = ${nameless}`
    const id = await pinned('__block_clear__')

    expect(pushRefusal(await update(id, '', { name: '__block_clear__' })).message).toBeUndefined()
    expect((await blockRow(id)).name).toBe('')
  })

  it('notifies nobody over a description a name-only edit carries along', async () => {
    const id = await pinned('__block_quiet__')

    const result = await update(id, '__block_quiet_b__', { name: '__block_quiet__' }, { description: mention })

    expect(pushRefusal(result).message).toBeUndefined()
    expect(await mentionRows()).toEqual([])
  })

  it('refuses a name a sibling block has, on the name field', async () => {
    await pinned('__block_sibling__')
    const id = await pinned('__block_rename__')

    const result = await update(id, '__block_sibling__', { name: '__block_rename__' })

    expect(pushRefusal(result)).toMatchObject({ message: 'blocks_nameExists', params: { name: '__block_sibling__' } })
    expect(result.details).toEqual({ field: 'name' })
  })

  it('saves a description of a block whose stored name a sibling shares, leaving the name unchecked', async () => {
    await pinned('__block_shared__')
    const id = await pinned('__block_shared_b__')
    await sql`update public.blocks set name = '__block_shared__' where id = ${id}`

    const result = await update(id, '__block_shared__', { description: null }, { description: 'mine' })

    expect(pushRefusal(result).message).toBeUndefined()
    expect((await blockRow(id)).description).toBe('mine')
  })

  it('refuses a map drag when someone else moved the pin, and applies one already stored', async () => {
    const id = await pinned('__block_drag__')
    await moveTo(id, 49.3)
    const was = { lat: 49.1, long: 11.5 }

    const stale = await client.push('blocks.setGeolocation', { id, lat: 49.2, long: 11.5, was })
    expect(pushRefusal(stale).message).toBe('queued_fieldChanged')
    expect(stale.details).toEqual({ conflicts: [{ at: null, by: null, field: 'pin' }], field: 'pin' })
    expect((await blockRow(id)).lat).toBe(49.3)

    const done = await client.push('blocks.setGeolocation', { id, lat: 49.3, long: 11.5, was })
    expect(pushRefusal(done).message).toBeUndefined()
  })
})
