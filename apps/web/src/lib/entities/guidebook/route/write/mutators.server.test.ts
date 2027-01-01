import {
  dropGuidebookRegion,
  reachable,
  seedBlock,
  seedMember,
  sql,
  type SeedUser,
} from '$lib/infra/db/connection/testDb'
import { seedWriter } from '$lib/infra/remote/harness/testHarness'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// The route mutators' wiring: what each answers and how a refusal arrives. The bodies are
// covered by `routes.server.test.ts` and the restore suites.
const REGION = '__route_mutators_region__'

let user: SeedUser
let member: SeedUser
let regionId: number
let blockId: number
let client: Awaited<ReturnType<typeof seedWriter>>['client']

beforeAll(async () => {
  if (!reachable) return
  const seeded = await seedWriter(REGION)
  ;({ client, regionId, user } = seeded)
  ;({ blockId } = await seedBlock(regionId, user.userId, 'route_mutators'))
  // A mentionable reader: `notificationRecipients` writes only for members.
  member = await seedMember(regionId, 'user@grnyte.rocks')
})

afterAll(async () => {
  if (!reachable) return
  await sql`delete from public.notifications where region_fk = ${regionId}`
  for (const table of ['routes_to_tags', 'routes_to_first_ascensionists', 'first_ascensionists']) {
    await sql`delete from ${sql('public.' + table)} where region_fk = ${regionId}`
  }
  await dropGuidebookRegion(regionId)
})

const create = (name: string) => client.push('routes.create', { blockId: String(blockId), name })

async function liveRoute(id: number) {
  const [row] = await sql<{ name: string }[]>`select name from public.routes where id = ${id} and deleted_at is null`
  return row
}

describe.skipIf(!reachable)('route mutators', () => {
  it('creates a route and answers its id', async () => {
    const result = await create('__route_mutators_created__')
    const id = (result.data as undefined | { id: number })?.id

    expect(result.error).toBeUndefined()
    expect(id).toBeTypeOf('number')
    expect(await liveRoute(id!)).toEqual({ name: '__route_mutators_created__' })
  })

  it('refuses a duplicate name on the name field', async () => {
    await create('__route_mutators_twin__')
    const result = await create('__route_mutators_twin__')

    expect(result.error).toBe('app')
    expect(JSON.parse(result.message ?? '{}')).toMatchObject({ message: 'routes_nameExists' })
    expect(result.details).toEqual({ field: 'name' })
  })

  it('deletes a fresh route, answers the snapshot, and restores from it', async () => {
    const id = ((await create('__route_mutators_undo__')).data as { id: number }).id

    const deleted = await client.push('routes.delete', { id })
    expect(deleted.data).toMatchObject({ mode: 'hard', routeId: id })
    expect(await liveRoute(id)).toBeUndefined()

    const restored = await client.push('routes.restore', deleted.data)
    const routeId = (restored.data as undefined | { routeId: number })?.routeId

    expect(restored.error).toBeUndefined()
    expect(await liveRoute(routeId!)).toEqual({ name: '__route_mutators_undo__' })
  })

  it('refuses a delete of a route that is not there, as the not-found message', async () => {
    const result = await client.push('routes.delete', { id: -1 })

    expect(result.error).toBe('app')
    expect(JSON.parse(result.message ?? '{}')).toMatchObject({ message: 'routes_notFound' })
  })
})

async function routeRow(id: number) {
  const [row] = await sql<{ description: null | string; grade_fk: null | number; name: string }[]>`
    select name, description, grade_fk from public.routes where id = ${id}`
  return row
}

const idOf = (result: { data?: unknown }) => (result.data as undefined | { id: number })?.id

describe.skipIf(!reachable)('a route edit writes only what it changed', () => {
  it('keeps a field another member changed meanwhile', async () => {
    const id = idOf(await create('__route_was_a__'))!
    await sql`update public.routes set description = 'theirs' where id = ${id}`

    const result = await client.push('routes.update', {
      blockId: String(blockId),
      description: '',
      id: String(id),
      name: '__route_was_b__',
      was: { name: '__route_was_a__' },
    })

    expect(result.error).toBeUndefined()
    expect(await routeRow(id)).toEqual({ description: 'theirs', grade_fk: null, name: '__route_was_b__' })
  })

  const update = (id: number, name: string, was?: object, extra: object = {}) =>
    client.push('routes.update', {
      blockId: String(blockId),
      description: '',
      id: String(id),
      name,
      ...(was == null ? {} : { was }),
      ...extra,
    })

  it('refuses the whole edit when the same field changed meanwhile', async () => {
    const id = idOf(await create('__route_conflict_a__'))!
    const [grade] = await sql<{ id: number }[]>`select id from public.grades order by id limit 1`
    await sql`update public.routes set name = '__route_conflict_theirs__', grade_fk = ${grade.id} where id = ${id}`

    const result = await update(
      id,
      '__route_conflict_mine__',
      { name: '__route_conflict_a__' },
      { description: 'mine' },
    )

    expect(JSON.parse(result.message ?? '{}')).toEqual({ message: 'queued_fieldChanged' })
    expect(result.details).toEqual({ conflicts: [{ at: null, by: null, field: 'name' }], field: 'name' })
    expect(await routeRow(id)).toEqual({ description: null, grade_fk: grade.id, name: '__route_conflict_theirs__' })
  })

  it('answers a resend whose result is already stored as applied, recording the change once', async () => {
    const id = idOf(await create('__route_resend_a__'))!
    const was = { name: '__route_resend_a__' }

    expect((await update(id, '__route_resend_b__', was)).error).toBeUndefined()
    expect((await update(id, '__route_resend_b__', was)).error).toBeUndefined()

    expect(await routeRow(id)).toEqual({ description: null, grade_fk: null, name: '__route_resend_b__' })
    const [changes] = await sql<{ count: number }[]>`
      select count(*)::int as count from public.changes c join public.events e on e.id = c.event_fk
      where e.route_fk = ${id} and c.column_name = 'name'`
    expect(changes.count).toBe(1)
  })

  // A device opens the form again with its own values, before it has this server's copy of the first save.
  it.each([
    ['name', { name: ' __route_twice_b__ ' }, '__route_twice_b__', { name: '__route_twice_c__' }, '__route_twice_c__'],
    ['description', { description: '' }, '', { description: 'Stand start' }, 'Stand start'],
    ['rating', { rating: '1' }, '1', { rating: '2' }, '2'],
    ['first_ascent_year', { firstAscentYear: '2020' }, '2020', { firstAscentYear: '' }, null],
  ])('accepts a %s saved twice, as the device replaces it: %j', async (column, first, was, second, end) => {
    const id = idOf(await create('__route_twice__'))!
    await sql`update public.routes set description = 'Sit start' where id = ${id}`
    const before = { description: 'Sit start', name: '__route_twice__' }
    const field = Object.keys(first)[0]

    const replaced = { [field]: before[field as keyof typeof before] ?? '' }
    expect((await update(id, '__route_twice__', replaced, first)).error).toBeUndefined()
    expect((await update(id, '__route_twice__', { [field]: was }, second)).error).toBeUndefined()

    const [row] = await sql<{ value: null | string }[]>`
      select ${sql(column)}::text as value from public.routes where id = ${id}`
    expect(row.value).toBe(end)
    await sql`update public.routes set name = ${`__route_twice_${id}__`} where id = ${id}`
  })

  it('accepts a grade taken away and given again, as the device replaces it', async () => {
    const id = idOf(await create('__route_grade_twice__'))!
    const [grade] = await sql<{ id: number }[]>`select id from public.grades order by id limit 1`
    const gradeFk = String(grade.id)
    await sql`update public.routes set grade_fk = ${grade.id} where id = ${id}`

    expect((await update(id, '__route_grade_twice__', { gradeFk }, { gradeFk: '' })).error).toBeUndefined()
    expect((await update(id, '__route_grade_twice__', { gradeFk: '' }, { gradeFk })).error).toBeUndefined()

    expect(await routeRow(id)).toMatchObject({ grade_fk: grade.id })
  })

  it('refuses a `was` naming the block, writing nothing', async () => {
    const id = idOf(await create('__route_forged__'))!

    const result = await update(id, '__route_forged_b__', { blockId: String(blockId), name: '__route_forged__' })

    expect(result.error).toBeDefined()
    expect(await routeRow(id)).toEqual({ description: null, grade_fk: null, name: '__route_forged__' })
  })

  it('names who changed each conflicting field and when', async () => {
    const id = idOf(await create('__route_who__'))!
    // The member renamed it; the description's change outlived its author's account.
    const logged = async (actor: null | number, column: string, from: string, to: string) => {
      const [event] = await sql<{ at: Date; id: number }[]>`
        insert into public.events (verb, region_fk, route_fk, actor_fk)
        values ('update', ${regionId}, ${id}, ${actor}) returning id, created_at as at`
      await sql`
        insert into public.changes (region_fk, event_fk, column_name, old_value, new_value)
        values (${regionId}, ${event.id}, ${column}, ${from}, ${to})`
      return event.at.toISOString()
    }
    const renamed = await logged(member.userId, 'name', '__route_who__', '__route_who_theirs__')
    const described = await logged(null, 'description', '', 'theirs')
    await sql`update public.routes set name = '__route_who_theirs__', description = 'theirs' where id = ${id}`

    const result = await update(
      id,
      '__route_who_mine__',
      { description: null, name: '__route_who__' },
      { description: 'mine' },
    )

    expect(result.details).toEqual({
      conflicts: [
        { at: described, by: null, field: 'description' },
        { at: renamed, by: member.userId, field: 'name' },
      ],
      field: 'description',
    })
  })

  it('refuses a grade changed meanwhile on the grade field', async () => {
    const id = idOf(await create('__route_grade_conflict__'))!
    const [grade, mine] = await sql<{ id: number }[]>`select id from public.grades order by id limit 2`
    await sql`update public.routes set grade_fk = ${grade.id} where id = ${id}`

    const result = await update(id, '__route_grade_conflict__', { gradeFk: null }, { gradeFk: String(mine.id) })

    expect(JSON.parse(result.message ?? '{}')).toEqual({ message: 'queued_fieldChanged' })
    expect(result.details).toEqual({ conflicts: [{ at: null, by: null, field: 'gradeFk' }], field: 'gradeFk' })
  })

  const scalarsOf = async (id: number) =>
    (
      await sql<{ first_ascent_year: null | number; grade_fk: null | number; rating: null | number }[]>`
        select first_ascent_year, grade_fk, rating from public.routes where id = ${id}`
    )[0]
  const votesOf = async (id: number) =>
    (
      await sql<{ user_grade_fk: null | number; user_rating: null | number }[]>`
        select user_grade_fk, user_rating from public.routes where id = ${id}`
    )[0]

  it("stores a grade and year it changed, counting the grade as the route's own vote", async () => {
    const id = idOf(await create('__route_scalars__'))!
    // Not id 0, which `gradeFk && null` would store unchanged.
    const [grade] = await sql<{ id: number }[]>`select id from public.grades where id > 0 order by id limit 1`

    const result = await update(
      id,
      '__route_scalars__',
      { firstAscentYear: null, gradeFk: null },
      { firstAscentYear: '1999', gradeFk: String(grade.id) },
    )

    expect(result.error).toBeUndefined()
    expect(await scalarsOf(id)).toEqual({ first_ascent_year: 1999, grade_fk: grade.id, rating: null })
    expect((await votesOf(id)).user_grade_fk).toBe(grade.id)
  })

  it("stores a rating it changed, counting it as the route's own vote", async () => {
    const id = idOf(await create('__route_rating__'))!

    expect((await update(id, '__route_rating__', { rating: null }, { rating: '2' })).error).toBeUndefined()

    expect(await scalarsOf(id)).toEqual({ first_ascent_year: null, grade_fk: null, rating: 2 })
    expect((await votesOf(id)).user_rating).toBe(2)
  })

  it('saves a description of a route whose stored name a sibling shares, leaving the name unchecked', async () => {
    const id = idOf(await create('__route_shared_name__'))!
    await create('__route_shared_name_twin__')
    await sql`update public.routes set name = '__route_shared_name_twin__' where id = ${id}`

    const result = await update(id, '__route_shared_name_twin__', { description: null }, { description: 'mine' })

    expect(result.error).toBeUndefined()
    expect((await routeRow(id)).description).toBe('mine')
  })

  it('tells a member the description it changed now mentions', async () => {
    const id = idOf(await create('__route_mention_on__'))!

    const result = await update(
      id,
      '__route_mention_on__',
      { description: null },
      { description: `!users:${member.userId}!` },
    )

    expect(result.error).toBeUndefined()
    await expect
      .poll(async () => {
        const [row] = await sql<{ count: number }[]>`
          select count(*)::int as count from public.notifications where route_fk = ${id} and source_type = 'mention'`
        return row.count
      })
      .toBe(1)
  })

  it('notifies nobody over a stale description a grade-only edit carries along', async () => {
    const id = idOf(await create('__route_mention__'))!
    const [grade] = await sql<{ id: number }[]>`select id from public.grades order by id limit 1`
    await sql`update public.routes set description = 'theirs' where id = ${id}`

    const result = await update(
      id,
      '__route_mention__',
      { gradeFk: null },
      { description: `!users:${member.userId}!`, gradeFk: String(grade.id) },
    )

    expect(result.error).toBeUndefined()
    expect(await routeRow(id)).toEqual({ description: 'theirs', grade_fk: grade.id, name: '__route_mention__' })
    const [mentions] = await sql<{ count: number }[]>`
      select count(*)::int as count from public.notifications where route_fk = ${id} and source_type = 'mention'`
    expect(mentions.count).toBe(0)
  })
})

const tagsOf = async (id: number) =>
  (await sql<{ tag: string }[]>`select tag_fk as tag from public.routes_to_tags where route_fk = ${id}`)
    .map((row) => row.tag)
    .sort()

const faNamesOf = async (id: number) =>
  (
    await sql<{ name: string }[]>`
      select fa.name from public.routes_to_first_ascensionists link
      join public.first_ascensionists fa on fa.id = link.first_ascensionist_fk
      where link.route_fk = ${id} order by fa.name`
  ).map((row) => row.name)

describe.skipIf(!reachable)('a route edit applies its list changes to the stored lists', () => {
  const edit = (id: number, name: string, value: object, was: object) =>
    client.push('routes.update', { blockId: String(blockId), id: String(id), name, ...value, was })

  it('keeps a tag another member added meanwhile', async () => {
    const id = idOf(await create('__route_tags_both__'))!
    await sql`insert into public.routes_to_tags (region_fk, route_fk, tag_fk) values (${regionId}, ${id}, 'SD')`

    const result = await edit(id, '__route_tags_both__', { tags: ['high'] }, { tags: [] })

    expect(result.error).toBeUndefined()
    expect(await tagsOf(id)).toEqual(['SD', 'high'])
  })

  it('does nothing for a tag removed that is already gone, and drops a forged one', async () => {
    const id = idOf(await create('__route_tags_gone__'))!

    const result = await edit(id, '__route_tags_gone__', { tags: ['__not_a_tag__'] }, { tags: ['high'] })

    expect(result.error).toBeUndefined()
    expect(await tagsOf(id)).toEqual([])
  })

  it('removes the tag it removed and logs the list it leaves', async () => {
    const id = idOf(await create('__route_tags_remove__'))!
    await sql`
      insert into public.routes_to_tags (region_fk, route_fk, tag_fk)
      values (${regionId}, ${id}, 'SD'), (${regionId}, ${id}, 'high')`

    const result = await edit(id, '__route_tags_remove__', { tags: ['high'] }, { tags: ['SD', 'high'] })

    expect(result.error).toBeUndefined()
    expect(await tagsOf(id)).toEqual(['high'])
    const [change] = await sql<{ new_value: string; old_value: string }[]>`
      select c.old_value, c.new_value from public.changes c join public.events e on e.id = c.event_fk
      where e.route_fk = ${id} and c.column_name = 'tags'`
    expect(change).toEqual({ new_value: 'high', old_value: 'SD,high' })
  })

  const linkClimbers = async (id: number, names: string[]) => {
    for (const name of names) {
      const [fa] = await sql<{ id: number }[]>`
        insert into public.first_ascensionists (name, region_fk) values (${name}, ${regionId}) returning id`
      await sql`
        insert into public.routes_to_first_ascensionists (region_fk, route_fk, first_ascensionist_fk)
        values (${regionId}, ${id}, ${fa.id})`
    }
  }

  it('unlinks the first ascensionist it removed and logs the names it leaves', async () => {
    const id = idOf(await create('__route_fa_remove__'))!
    await linkClimbers(id, ['__fa_keep__', '__fa_drop__'])
    const was = { firstAscensionists: [{ name: '__fa_keep__' }, { name: '__fa_drop__' }] }

    const result = await edit(id, '__route_fa_remove__', { firstAscensionists: [{ name: '__fa_keep__' }] }, was)

    expect(result.error).toBeUndefined()
    expect(await faNamesOf(id)).toEqual(['__fa_keep__'])
    const [change] = await sql<{ new_value: string; old_value: string }[]>`
      select c.old_value, c.new_value from public.changes c join public.events e on e.id = c.event_fk
      where e.route_fk = ${id} and c.column_name = 'firstAscensionists'`
    expect(change).toEqual({ new_value: '__fa_keep__', old_value: '__fa_drop__,__fa_keep__' })
  })

  it('adds a first ascensionist beside linked ones and removes two, logging the names it leaves', async () => {
    const id = idOf(await create('__route_fa_swap__'))!
    await linkClimbers(id, ['__fa_a__', '__fa_b__', '__fa_c__'])
    const was = { firstAscensionists: [{ name: '__fa_a__' }, { name: '__fa_b__' }, { name: '__fa_c__' }] }
    const value = { firstAscensionists: [{ name: '__fa_a__' }, { name: '__fa_d__' }] }

    const result = await edit(id, '__route_fa_swap__', value, was)

    expect(result.error).toBeUndefined()
    expect(await faNamesOf(id)).toEqual(['__fa_a__', '__fa_d__'])
    const [change] = await sql<{ new_value: string }[]>`
      select c.new_value from public.changes c join public.events e on e.id = c.event_fk
      where e.route_fk = ${id} and c.column_name = 'firstAscensionists'`
    expect(change.new_value).toBe('__fa_a__,__fa_d__')
  })

  it('adds a tag beside a stored one and logs the whole list', async () => {
    const id = idOf(await create('__route_tags_add__'))!
    await sql`insert into public.routes_to_tags (region_fk, route_fk, tag_fk) values (${regionId}, ${id}, 'SD')`

    const result = await edit(id, '__route_tags_add__', { tags: ['SD', 'high'] }, { tags: ['SD'] })

    expect(result.error).toBeUndefined()
    const [change] = await sql<{ new_value: string }[]>`
      select c.new_value from public.changes c join public.events e on e.id = c.event_fk
      where e.route_fk = ${id} and c.column_name = 'tags'`
    expect(change.new_value).toBe('SD,high')
  })

  it('keeps the caller linked when they swap their chip for their account under another name', async () => {
    const id = idOf(await create('__route_fa_claim__'))!
    await linkClimbers(id, ['__fa_rob__'])
    await sql`update public.first_ascensionists set user_fk = ${user.userId} where name = '__fa_rob__' and region_fk = ${regionId}`
    const value = { firstAscensionists: [{ name: '__fa_robert__', userFk: String(user.userId) }] }

    const result = await edit(id, '__route_fa_claim__', value, { firstAscensionists: [{ name: '__fa_rob__' }] })

    expect(result.error).toBeUndefined()
    expect(await faNamesOf(id)).toEqual(['__fa_rob__'])
  })

  it('removes them under the name it linked, which the device shows after that swap', async () => {
    const id = idOf(await create('__route_fa_renamed__'))!
    await linkClimbers(id, ['__fa_kim__'])
    await sql`update public.first_ascensionists set user_fk = null where user_fk = ${user.userId} and region_fk = ${regionId}`
    await sql`update public.first_ascensionists set user_fk = ${user.userId} where name = '__fa_kim__' and region_fk = ${regionId}`
    const userFk = String(user.userId)
    const value = { firstAscensionists: [{ name: '__fa_kimberly__', userFk }] }
    await edit(id, '__route_fa_renamed__', value, { firstAscensionists: [{ name: '__fa_kim__' }] })

    const linked = { firstAscensionists: [{ name: '__fa_kim__', userFk }] }
    expect((await edit(id, '__route_fa_renamed__', { firstAscensionists: [] }, linked)).error).toBeUndefined()

    expect(await faNamesOf(id)).toEqual([])
  })

  it('does not bring back a first ascensionist another member removed meanwhile', async () => {
    const id = idOf(await create('__route_fa_gone__'))!
    await linkClimbers(id, ['__fa_stays__'])
    const both = [{ name: '__fa_stays__' }, { name: '__fa_removed_meanwhile__' }]

    const result = await edit(
      id,
      '__route_fa_gone__',
      { firstAscensionists: both, tags: ['high'] },
      { firstAscensionists: both, tags: [] },
    )

    expect(result.error).toBeUndefined()
    expect(await faNamesOf(id)).toEqual(['__fa_stays__'])
  })

  it('does not bring back a tag another member removed meanwhile', async () => {
    const id = idOf(await create('__route_tags_removed__'))!

    const result = await edit(id, '__route_tags_removed__', { tags: ['SD', 'high'] }, { tags: ['SD'] })

    expect(result.error).toBeUndefined()
    expect(await tagsOf(id)).toEqual(['high'])
  })

  it('links a first ascensionist another member added meanwhile once', async () => {
    const id = idOf(await create('__route_fa_both__'))!
    await linkClimbers(id, ['__fa_both_added__'])

    const value = { firstAscensionists: [{ name: '__fa_both_added__' }] }
    const result = await edit(id, '__route_fa_both__', value, { firstAscensionists: [] })

    expect(result.error).toBeUndefined()
    expect(await faNamesOf(id)).toEqual(['__fa_both_added__'])
  })

  it('links a first ascensionist by a new name once when the edit is sent twice', async () => {
    const id = idOf(await create('__route_fa_twice__'))!
    const value = { firstAscensionists: [{ name: '__fa_new_name__' }] }

    expect((await edit(id, '__route_fa_twice__', value, { firstAscensionists: [] })).error).toBeUndefined()
    expect((await edit(id, '__route_fa_twice__', value, { firstAscensionists: [] })).error).toBeUndefined()

    expect(await faNamesOf(id)).toEqual(['__fa_new_name__'])
    const [rows] = await sql<{ count: number }[]>`
      select count(*)::int as count from public.first_ascensionists where region_fk = ${regionId} and name = '__fa_new_name__'`
    expect(rows.count).toBe(1)
  })
})
