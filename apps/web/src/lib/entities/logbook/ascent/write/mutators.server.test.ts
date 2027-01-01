import {
  createThrowawayUser,
  dropGuidebookRegion,
  dropThrowawayUser,
  reachable,
  seedRegion,
  sql,
  type SeedUser,
} from '$lib/infra/db/connection/testDb'
import { pushRefusal, writeClient } from '$lib/infra/remote/harness/testHarness'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// The ascent mutators' wiring: what each answers, how a refusal arrives, and that a delete's
// notice runs after commit.
const REGION = '__ascent_mutators_region__'

let admin: SeedUser
let climber: SeedUser
let regionId: number
let routeId: number
let adminClient: ReturnType<typeof writeClient>
let climberClient: ReturnType<typeof writeClient>

beforeAll(async () => {
  if (!reachable) return
  const seeded = await seedRegion(REGION, 'region_admin')
  admin = seeded.user
  regionId = seeded.regionId
  climber = await createThrowawayUser('ascent_mutators')
  await sql`
    insert into public.region_members (region_fk, user_fk, auth_user_fk, role, is_active)
    values (${regionId}, ${climber.userId}, ${climber.authId}, 'region_user', true)`
  adminClient = writeClient(admin.authId)
  climberClient = writeClient(climber.authId)

  const [area] = await sql<{ id: number }[]>`
    insert into public.areas (name, type, region_fk, created_by)
    values ('__ascent_mutators_area__', 'area', ${regionId}, ${admin.userId}) returning id`
  const [block] = await sql<{ id: number }[]>`
    insert into public.blocks (name, area_fk, region_fk, created_by, "order")
    values ('__ascent_mutators_block__', ${area.id}, ${regionId}, ${admin.userId}, 0) returning id`
  const [route] = await sql<{ id: number }[]>`
    insert into public.routes (name, block_fk, region_fk, created_by, area_fks, area_ids)
    values ('__ascent_mutators_route__', ${block.id}, ${regionId}, ${admin.userId}, ${[area.id]}, ${`^${area.id}$`})
    returning id`
  routeId = route.id
})

afterAll(async () => {
  if (!reachable) return
  await sql`delete from public.notifications where region_fk = ${regionId}`
  await sql`delete from public.ascents where region_fk = ${regionId}`
  await dropGuidebookRegion(regionId)
  await dropThrowawayUser(climber)
})

const log = (client: ReturnType<typeof writeClient>, notes = '') =>
  client.push('ascents.create', { dateTime: '2026-10-01', notes, routeId: String(routeId), type: 'flash' })
const idOf = (result: { data?: unknown }) => (result.data as undefined | { id: number })?.id

async function stored(id: number) {
  const [row] = await sql<{ notes: null | string; type: string }[]>`
    select notes, type from public.ascents where id = ${id} and deleted_at is null`
  return row
}

describe.skipIf(!reachable)('ascent mutators', () => {
  it('logs an ascent and answers its id', async () => {
    const result = await log(climberClient, '__ascent_mutators_logged__')

    expect(result.error).toBeUndefined()
    expect(await stored(idOf(result)!)).toEqual({ notes: '__ascent_mutators_logged__', type: 'flash' })
  })

  it('makes one ascent and one event for a device id sent twice', async () => {
    // Each push is a new write id: the second is a resend after `applied_writes` let the first go.
    const args = { dateTime: '2026-10-01', routeId: String(routeId), type: 'flash', uuid: crypto.randomUUID() }
    const first = await climberClient.push('ascents.create', args)
    const second = await climberClient.push('ascents.create', args)

    expect(second.error).toBeUndefined()
    expect(idOf(second)).toBe(idOf(first))
    const rows = await sql`select id from public.ascents where uuid = ${args.uuid}`
    const events = await sql`select 1 from public.events where ascent_fk = ${idOf(first)!}`
    expect([rows.length, events.length]).toEqual([1, 1])
  })

  it('answers a resent device id with its ascent after the route was deleted', async () => {
    const args = { dateTime: '2026-10-01', routeId: String(routeId), type: 'flash', uuid: crypto.randomUUID() }
    const first = await climberClient.push('ascents.create', args)
    await sql`update public.routes set deleted_at = now() where id = ${routeId}`
    try {
      const again = await climberClient.push('ascents.create', args)

      expect(again.error).toBeUndefined()
      expect(idOf(again)).toBe(idOf(first))
    } finally {
      await sql`update public.routes set deleted_at = null where id = ${routeId}`
    }
  })

  it('refuses a device id another member logged, naming nothing of their ascent', async () => {
    const args = { dateTime: '2026-10-01', routeId: String(routeId), type: 'flash', uuid: crypto.randomUUID() }
    await adminClient.push('ascents.create', args)

    const result = await climberClient.push('ascents.create', { ...args, notes: '__ascent_mutators_foreign__' })

    expect(result.data).toBeUndefined()
    expect(pushRefusal(result)).toMatchObject({ message: 'error_server_title' })
    const [row] = await sql`select 1 from public.ascents where notes = '__ascent_mutators_foreign__'`
    expect(row).toBeUndefined()
  })

  it('refuses an ascent whose device id is not a uuid', async () => {
    const result = await climberClient.push('ascents.create', {
      dateTime: '2026-10-01',
      notes: '__ascent_mutators_bad_uuid__',
      routeId: String(routeId),
      type: 'flash',
      uuid: 'not-a-uuid',
    })

    expect(result.error).toBeDefined()
    const [row] = await sql`select 1 from public.ascents where notes = '__ascent_mutators_bad_uuid__'`
    expect(row).toBeUndefined()
  })

  it('refuses an ascent of a route that is not there, at form level', async () => {
    const result = await climberClient.push('ascents.create', { dateTime: '2026-10-01', routeId: '-1', type: 'flash' })

    expect(JSON.parse(result.message ?? '{}')).toMatchObject({ message: 'routes_notFound' })
    expect(result.details).toEqual({ field: null })
  })

  it('edits your own ascent and answers its route', async () => {
    const id = idOf(await log(climberClient))!
    const result = await climberClient.push('ascents.update', {
      dateTime: '2026-10-02',
      id: String(id),
      notes: '__ascent_mutators_edited__',
      routeId: String(routeId),
      type: 'redpoint',
      was: { notes: null, type: 'flash' },
    })

    expect(result.data).toEqual({ id, routeFk: routeId })
    expect(await stored(id)).toEqual({ notes: '__ascent_mutators_edited__', type: 'redpoint' })
  })

  it('folds an edit named by the device id, sent behind its create, into the logging, telling nobody', async () => {
    const uuid = crypto.randomUUID()
    await climberClient.push('ascents.create', {
      dateTime: '2026-10-01',
      routeId: String(routeId),
      type: 'flash',
      uuid,
    })
    const result = await climberClient.push('ascents.update', {
      dateTime: '2026-10-01',
      id: uuid,
      notes: '__ascent_mutators_device_edit__',
      routeId: String(routeId),
      type: 'flash',
      was: { notes: null },
    })

    const id = (result.data as { id: number }).id
    expect(await stored(id)).toEqual({ notes: '__ascent_mutators_device_edit__', type: 'flash' })
    expect(await sql`select verb from public.events where ascent_fk = ${id}`).toEqual([{ verb: 'create' }])
    const notices =
      await sql`select 1 from public.notifications where source_type = 'ascent_edited' and ascent_fk = ${id}`
    expect(notices).toHaveLength(0)
  })

  it('refuses an edit of somebody else ascent', async () => {
    const id = idOf(await log(adminClient))!
    const result = await climberClient.push('ascents.update', {
      dateTime: '2026-10-02',
      id: String(id),
      routeId: String(routeId),
      type: 'attempt',
      was: { type: 'flash' },
    })

    expect(JSON.parse(result.message ?? '{}')).toMatchObject({ message: 'form_noPermission' })
    expect((await stored(id))?.type).toBe('flash')
  })

  it('deletes an ascent and tells the climber after commit', async () => {
    const id = idOf(await log(climberClient))!

    expect(await adminClient.push('ascents.delete', { id })).toEqual({})
    expect(await stored(id)).toBeUndefined()
    const notices = await sql`
      select 1 from public.notifications
      where user_fk = ${climber.userId} and source_type = 'ascent_deleted' and route_fk = ${routeId}`
    expect(notices).toHaveLength(1)
  })
})

describe.skipIf(!reachable)('an ascent edit writes only what it changed', () => {
  const edit = (client: ReturnType<typeof writeClient>, id: number, values: object, was?: object) =>
    client.push('ascents.update', {
      dateTime: '2026-10-01',
      id: String(id),
      routeId: String(routeId),
      type: 'flash',
      ...values,
      ...(was == null ? {} : { was }),
    })
  const ratingOf = async (id: number) =>
    (await sql<{ rating: null | number }[]>`select rating from public.ascents where id = ${id}`)[0].rating
  const mentionsOfAdmin = async () =>
    (
      await sql<{ count: number }[]>`
        select count(*)::int as count from public.notifications
        where user_fk = ${admin.userId} and source_type = 'mention' and region_fk = ${regionId}`
    )[0].count

  it('refuses an edit without `was` and writes nothing', async () => {
    const id = idOf(await log(climberClient))!

    expect((await edit(climberClient, id, { notes: '__ascent_nowas__' })).error).toBeDefined()
    expect(await stored(id)).toEqual({ notes: null, type: 'flash' })
  })

  it('refuses a field an admin changed meanwhile, naming the admin', async () => {
    const id = idOf(await log(climberClient))!
    expect((await edit(adminClient, id, { notes: '__ascent_admin_notes__' }, { notes: null })).error).toBeUndefined()

    const result = await edit(climberClient, id, { notes: '__ascent_mine__' }, { notes: '' })

    expect(JSON.parse(result.message ?? '{}')).toEqual({ message: 'queued_fieldChanged' })
    expect(result.details).toMatchObject({ conflicts: [{ by: admin.userId, field: 'notes' }], field: 'notes' })
    expect(await stored(id)).toEqual({ notes: '__ascent_admin_notes__', type: 'flash' })
  })

  it('keeps a field an admin changed when the edit changed another', async () => {
    const id = idOf(await log(climberClient))!
    expect(
      (await edit(adminClient, id, { notes: '__ascent_kept__', rating: '3' }, { notes: null, rating: null })).error,
    ).toBeUndefined()

    const result = await edit(climberClient, id, { type: 'redpoint' }, { type: 'flash' })

    expect(result.error).toBeUndefined()
    expect(await stored(id)).toEqual({ notes: '__ascent_kept__', type: 'redpoint' })
    expect(await ratingOf(id)).toBe(3)
  })

  it('applies a rating changed over the stored one', async () => {
    const id = idOf(await log(climberClient))!
    expect((await edit(adminClient, id, { rating: '3' }, { rating: null })).error).toBeUndefined()

    const result = await edit(climberClient, id, { rating: '1' }, { rating: '3' })

    expect(result.error).toBeUndefined()
    expect(await ratingOf(id)).toBe(1)
  })

  // A device opens the form again with its own values, before it has this server's copy of the first save.
  it.each([
    ['date_time', { dateTime: '2026-10-02' }, { dateTime: '2026-10-03' }, '2026-10-03'],
    ['type', { type: 'redpoint' }, { type: 'repeat' }, 'repeat'],
    ['notes', { notes: 'Toe' }, { notes: 'Heel' }, 'Heel'],
    ['notes', { notes: '' }, { notes: 'Heel' }, 'Heel'],
    ['rating', { rating: 1 }, { rating: undefined }, null],
    ['humidity', { humidity: 0 }, { humidity: 5 }, '5'],
    ['temperature', { temperature: -4 }, { temperature: undefined }, null],
  ])('accepts a %s saved twice, as the device replaces it: %j', async (column, first, second, end) => {
    const id = idOf(await log(climberClient, 'Left heel'))!
    const before = { dateTime: '2026-10-01', notes: 'Left heel', type: 'flash' }
    const field = Object.keys(first)[0]
    const texts = (values: object) =>
      Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value?.toString()]))

    const was = { [field]: before[field as keyof typeof before] ?? null }
    expect((await edit(climberClient, id, texts(first), was)).error).toBeUndefined()
    expect((await edit(climberClient, id, texts(second), first)).error).toBeUndefined()

    const [row] = await sql<{ value: null | string }[]>`
      select ${sql(column)}::text as value from public.ascents where id = ${id}`
    expect(row.value?.slice(0, 10) ?? null).toBe(end)
  })

  it('accepts a grade taken away and given again, as the device replaces it', async () => {
    const id = idOf(await log(climberClient))!
    const [grade] = await sql<{ id: number }[]>`select id from public.grades order by id limit 1`
    await sql`update public.ascents set grade_fk = ${grade.id} where id = ${id}`

    expect((await edit(climberClient, id, {}, { gradeFk: grade.id })).error).toBeUndefined()
    expect((await edit(climberClient, id, { gradeFk: String(grade.id) }, { gradeFk: null })).error).toBeUndefined()

    const [row] = await sql<{ grade_fk: number }[]>`select grade_fk from public.ascents where id = ${id}`
    expect(row).toEqual({ grade_fk: grade.id })
  })

  it('answers a resend whose result is already stored as applied, recording the change once', async () => {
    const id = idOf(await log(climberClient))!

    expect((await edit(climberClient, id, { type: 'repeat' }, { type: 'flash' })).error).toBeUndefined()
    expect((await edit(climberClient, id, { type: 'repeat' }, { type: 'flash' })).error).toBeUndefined()

    const [changes] = await sql<{ count: number }[]>`
      select count(*)::int as count from public.changes c join public.events e on e.id = c.event_fk
      where e.ascent_fk = ${id} and c.column_name = 'type'`
    expect(changes.count).toBe(1)
  })

  it('notifies nobody over notes a type-only edit carries along', async () => {
    const id = idOf(await log(climberClient))!
    const before = await mentionsOfAdmin()

    const result = await edit(
      climberClient,
      id,
      { notes: `!users:${admin.userId}!`, type: 'repeat' },
      { type: 'flash' },
    )

    expect(result.error).toBeUndefined()
    expect(await mentionsOfAdmin()).toBe(before)
  })

  it('tells a member the notes it changed now mention', async () => {
    const id = idOf(await log(climberClient))!
    const before = await mentionsOfAdmin()

    const result = await edit(climberClient, id, { notes: `!users:${admin.userId}!` }, { notes: '' })

    expect(result.error).toBeUndefined()
    await expect.poll(mentionsOfAdmin).toBe(before + 1)
  })

  it('refuses a `was` naming a field the edit form cannot change, writing nothing', async () => {
    const id = idOf(await log(climberClient))!

    const result = await edit(climberClient, id, { type: 'repeat' }, { routeId: 1, type: 'flash' })

    expect(result.error).toBeDefined()
    expect((await stored(id))?.type).toBe('flash')
  })
})
