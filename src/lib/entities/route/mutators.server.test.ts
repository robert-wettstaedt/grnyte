import { reachable, seedRegion, seedUsers, sql, type SeedUser } from '$lib/db/testDb'
import { zeroClient } from '$lib/remote/testHarness'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { routeListsFingerprint } from './fingerprint'

// The route mutators' wiring: what each answers and how a refusal arrives. The bodies are
// covered by `routes.server.test.ts` and the restore suites.
const REGION = '__route_mutators_region__'

let user: SeedUser
let member: SeedUser
let regionId: number
// fallow-ignore-next-line code-duplication -- each mutator suite seeds and tears down its own region
let blockId: number
let client: ReturnType<typeof zeroClient>

beforeAll(async () => {
  if (!reachable) return

  const seeded = await seedRegion(REGION, 'region_maintainer')
  user = seeded.user
  regionId = seeded.regionId
  client = zeroClient(user.authId)
  // A mentionable reader: `notificationRecipients` writes only for members.
  member = (await seedUsers({ member: 'user@grnyte.rocks' })).member
  await sql`
    insert into public.region_members (region_fk, user_fk, auth_user_fk, role, is_active)
    values (${regionId}, ${member.userId}, ${member.authId}, 'region_user', true)`

  const [area] = await sql<{ id: number }[]>`
    insert into public.areas (name, type, region_fk, created_by)
    values ('__route_mutators_area__', 'area', ${regionId}, ${user.userId}) returning id`
  const [block] = await sql<{ id: number }[]>`
    insert into public.blocks (name, area_fk, region_fk, created_by, "order")
    values ('__route_mutators_block__', ${area.id}, ${regionId}, ${user.userId}, 0) returning id`
  blockId = block.id
})

afterAll(async () => {
  if (!reachable) return
  await client.cleanup()
  await sql`delete from public.notifications where region_fk = ${regionId}`
  await sql`delete from public.events where region_fk = ${regionId}`
  for (const table of ['routes_to_tags', 'routes_to_first_ascensionists', 'first_ascensionists']) {
    await sql`delete from ${sql('public.' + table)} where region_fk = ${regionId}`
  }
  await sql`delete from public.routes where region_fk = ${regionId}`
  await sql`delete from public.blocks where region_fk = ${regionId}`
  await sql`delete from public.areas where region_fk = ${regionId}`
  await sql`delete from public.region_members where region_fk = ${regionId}`
  await sql`delete from public.regions where id = ${regionId}`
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

  it('refuses the whole edit when the same field changed meanwhile, naming the stored value', async () => {
    const id = idOf(await create('__route_clash_a__'))!
    await sql`update public.routes set name = '__route_clash_theirs__' where id = ${id}`

    const result = await update(id, '__route_clash_mine__', { name: '__route_clash_a__' }, { description: 'mine' })

    expect(JSON.parse(result.message ?? '{}')).toMatchObject({
      message: 'routes_fieldChanged',
      params: { value: '__route_clash_theirs__' },
    })
    expect(result.details).toEqual({ field: 'name' })
    expect(await routeRow(id)).toEqual({ description: null, grade_fk: null, name: '__route_clash_theirs__' })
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

  it('writes the whole form without `was`, as a tab from before the release does', async () => {
    const id = idOf(await create('__route_old_tab__'))!
    await sql`update public.routes set description = 'theirs' where id = ${id}`

    expect(
      (await update(id, '__route_old_tab__', undefined, { known: routeListsFingerprint([], []) })).error,
    ).toBeUndefined()
    expect(await routeRow(id)).toEqual({ description: null, grade_fk: null, name: '__route_old_tab__' })
  })

  it('refuses a `was` naming the block, writing nothing', async () => {
    const id = idOf(await create('__route_forged__'))!

    const result = await update(id, '__route_forged_b__', { blockId: String(blockId), name: '__route_forged__' })

    expect(result.error).toBeDefined()
    expect(await routeRow(id)).toEqual({ description: null, grade_fk: null, name: '__route_forged__' })
  })

  it('names a grade changed meanwhile in the reader’s scale, not by its id', async () => {
    const id = idOf(await create('__route_grade_clash__'))!
    const [grade] = await sql<
      { id: number; V: string }[]
    >`select id, "V" from public.grades where "V" is not null order by id desc limit 1`
    const [mine] = await sql<{ id: number }[]>`select id from public.grades where id <> ${grade.id} order by id limit 1`
    // The CI seed leaves `users.user_settings_fk` unset; the session reads the scale through it.
    const [{ linked }] = await sql<{ linked: null | number }[]>`
      select user_settings_fk as linked from public.users where id = ${user.userId}`
    await sql`update public.user_settings set grading_scale = 'V' where user_fk = ${user.userId}`
    await sql`
      update public.users set user_settings_fk = (select id from public.user_settings where user_fk = ${user.userId})
      where id = ${user.userId}`
    await sql`update public.routes set grade_fk = ${grade.id} where id = ${id}`

    const result = await update(id, '__route_grade_clash__', { gradeFk: null }, { gradeFk: String(mine.id) })

    await sql`update public.user_settings set grading_scale = 'FB' where user_fk = ${user.userId}`
    await sql`update public.users set user_settings_fk = ${linked} where id = ${user.userId}`
    expect(JSON.parse(result.message ?? '{}')).toMatchObject({
      message: 'routes_fieldChanged',
      params: { value: grade.V },
    })
    expect(result.details).toEqual({ field: 'gradeFk' })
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
