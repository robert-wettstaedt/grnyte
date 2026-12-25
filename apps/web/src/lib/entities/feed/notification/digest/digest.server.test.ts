import { BLOCK_ORDER_METADATA } from '$lib/entities/guidebook/block/order/order'
// @vitest-environment node
/**
 * The digest sentence, against a real database.
 *
 * This is the half of push that cannot be checked by looking at it: the claim is that the SAME
 * catalogue the feed card renders can be rendered server-side, per recipient, in that account's
 * language, from plain rows plus one `select id, name`. A mock would only assert that the code
 * calls the functions it calls; what is worth proving is that the sentence comes out whole, in
 * both locales, with the entity named.
 *
 * Skipped when DATABASE_URL is unreachable so `npm test` still passes without a local database.
 */
import { createThrowawayUser, dropThrowawayUser, reachable, sql, type SeedUser } from '$lib/infra/db/connection/testDb'
import { m } from '$lib/paraglide/messages'
import { stringifyDeletedAscent } from '@grnyte/shared/entities/feed/event/metadata'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { digestCopy, entityNames, type DigestEvent } from './digest.server'

const REGION_NAME = '__digest_test__'

let actor = {} as SeedUser
let regionId = 0
let areaId = 0
let blockId = 0
let routeId = 0
let ascentId = 0

const names = () => new Map([[actor.userId, 'Anna']])

/** An event row as the cron selects it, parent hops joined. */
const event = (over: Partial<DigestEvent> = {}): DigestEvent => ({
  actorFk: actor.userId,
  areaFk: null,
  ascentFk: null,
  ascentType: null,
  batch: null,
  blockFk: null,
  createdAt: new Date('2026-08-01T10:00:00Z'),
  fileFk: null,
  id: 1,
  metadata: null,
  parentId: blockId,
  parentType: 'block',
  regionFk: regionId,
  routeFk: routeId,
  subjectFk: null,
  verb: 'create',
  ...over,
})

async function removeFixtures() {
  await sql`delete from public.ascents where region_fk in (select id from public.regions where name = ${REGION_NAME})`
  await sql`delete from public.routes where region_fk in (select id from public.regions where name = ${REGION_NAME})`
  await sql`delete from public.blocks where region_fk in (select id from public.regions where name = ${REGION_NAME})`
  await sql`delete from public.areas where region_fk in (select id from public.regions where name = ${REGION_NAME})`
  await sql`delete from public.regions where name = ${REGION_NAME}`
}

beforeAll(async () => {
  if (!reachable) return

  await removeFixtures()
  actor = await createThrowawayUser('digest')
  ;[{ id: regionId }] = await sql<{ id: number }[]>`
    insert into public.regions (name, created_by, max_members)
    values (${REGION_NAME}, ${actor.userId}, 10) returning id`
  ;[{ id: areaId }] = await sql<{ id: number }[]>`
    insert into public.areas (name, created_by, region_fk, type)
    values ('Klein Ilsetal', ${actor.userId}, ${regionId}, 'sector') returning id`
  ;[{ id: blockId }] = await sql<{ id: number }[]>`
    insert into public.blocks (name, created_by, region_fk, area_fk, "order")
    values ('Nordblock', ${actor.userId}, ${regionId}, ${areaId}, 0) returning id`
  ;[{ id: routeId }] = await sql<{ id: number }[]>`
    insert into public.routes (name, created_by, region_fk, block_fk)
    values ('Kante direkt', ${actor.userId}, ${regionId}, ${blockId}) returning id`
  ;[{ id: ascentId }] = await sql<{ id: number }[]>`
    insert into public.ascents (type, created_by, region_fk, route_fk)
    values ('flash', ${actor.userId}, ${regionId}, ${routeId}) returning id`
})

afterAll(async () => {
  if (reachable) {
    await removeFixtures()
    await dropThrowawayUser(actor)
  }
  await sql.end()
})

describe.skipIf(!reachable)('entityNames', () => {
  it('resolves each kind off its own table', async () => {
    const resolved = await entityNames([
      { id: String(areaId), type: 'area' },
      { id: String(blockId), type: 'block' },
      { id: String(routeId), type: 'route' },
      { id: String(actor.userId), type: 'user' },
      { id: String(ascentId), type: 'ascent' },
    ])

    expect(resolved.get(`area:${areaId}`)).toBe('Klein Ilsetal')
    expect(resolved.get(`block:${blockId}`)).toBe('Nordblock')
    expect(resolved.get(`route:${routeId}`)).toBe('Kante direkt')
    expect(resolved.get(`user:${actor.userId}`)).toBe(actor.email)
    expect(resolved.get(`ascent:${ascentId}`)).toBe('Kante direkt')
  })

  it('names a nameless area, route and ascent instead of returning the empty string', async () => {
    // Every kind except `block` came off `row.name` raw, so a push about a nameless route arrived
    // blank while the screen read "Unnamed". Whitespace for the area: legacy rows are untrimmed.
    const [{ id: blankArea }] = await sql<{ id: number }[]>`
      insert into public.areas (name, created_by, region_fk, type)
      values ('   ', ${actor.userId}, ${regionId}, 'sector') returning id`
    const [{ id: blankRoute }] = await sql<{ id: number }[]>`
      insert into public.routes (name, created_by, region_fk, block_fk)
      values ('', ${actor.userId}, ${regionId}, ${blockId}) returning id`
    const [{ id: blankAscent }] = await sql<{ id: number }[]>`
      insert into public.ascents (type, created_by, region_fk, route_fk)
      values ('flash', ${actor.userId}, ${regionId}, ${blankRoute}) returning id`

    const refs = [
      { id: String(blankArea), type: 'area' as const },
      { id: String(blankRoute), type: 'route' as const },
      { id: String(blankAscent), type: 'ascent' as const },
    ]

    const resolved = await entityNames(refs)
    expect(resolved.get(`area:${blankArea}`)).toBe(m.common_unnamed())
    expect(resolved.get(`route:${blankRoute}`)).toBe(m.common_unnamed())
    // An ascent is named by its route, off the same joined column, so it had the same hole.
    expect(resolved.get(`ascent:${blankAscent}`)).toBe(m.common_unnamed())

    // A route, not a block: `common_unnamed` differs between locales, `common_block` does not,
    // so only this reddens if the locale thread is cut.
    const german = await entityNames(refs, 'de')
    expect(german.get(`route:${blankRoute}`)).toBe(m.common_unnamed({}, { locale: 'de' }))
  })

  it('asks nothing of an empty ref list', async () => {
    expect(await entityNames([])).toEqual(new Map())
  })

  // The polymorphic id is text, so a row can carry something that is not a number at all.
  it('ignores a ref whose id is not an id', async () => {
    expect(await entityNames([{ id: 'not-a-number', type: 'route' }])).toEqual(new Map())
  })
})

describe.skipIf(!reachable)('digestCopy', () => {
  it('has nothing to say about an empty batch', async () => {
    expect(await digestCopy([], names(), 'en')).toBeUndefined()
  })

  /**
   * The headline is the newest group's, rendered through the catalogue and naming the entity.
   *
   * Always the third person, which the exact title below pins: a digest can only ever contain
   * other people's activity (the query excludes the reader's own), so the "You added…" branch
   * must never be reachable from here.
   */
  it('renders the same sentence the feed card would, with the entity named', async () => {
    const copy = await digestCopy([event()], names(), 'en')

    expect(copy?.title).toBe('Anna added the route Kante direkt')
    // Nothing else queued, so nothing to count.
    expect(copy?.body).toBeUndefined()
  })

  /** Per recipient, off `contact_locale`, which is the whole reason the renderer takes a locale. */
  it('renders in the recipient s language', async () => {
    const copy = await digestCopy([event()], names(), 'de')

    expect(copy?.title).toBe('Anna hat die Route Kante direkt hinzugefügt')
  })

  /** Everything past the newest group is a number, not a list: a push nobody finishes reading. */
  it('counts the rest rather than listing it', async () => {
    const older = Array.from({ length: 4 }, (_, index) =>
      event({
        areaFk: areaId,
        // Far enough apart that the grouping cannot fold them into the newest one.
        createdAt: new Date(Date.parse('2026-08-01T10:00:00Z') - (index + 1) * 6 * 60 * 60 * 1000),
        id: 100 + index,
        parentId: null,
        parentType: null,
        routeFk: null,
      }),
    )

    const copy = await digestCopy([event(), ...older], names(), 'en')

    expect(copy?.title).toBe('Anna added the route Kante direkt')
    expect(copy?.body).toBe('and 4 more updates')
  })

  it('announces a batch as one import and counts the rest', async () => {
    const at = (hoursAgo: number) => new Date(Date.parse('2026-08-01T10:00:00Z') - hoursAgo * 60 * 60 * 1000)
    const head = event({ batch: 'b1', batchSize: 3, createdAt: at(0), id: 202 })
    const older = event({ createdAt: at(12), id: 300 })

    const en = await digestCopy([head, older], names(), 'en')
    const de = await digestCopy([head, older], names(), 'de')

    expect(en).toEqual({ body: 'and 1 more updates', title: 'Anna imported 3 changes from the guidebook' })
    expect(de?.title).toBe('Anna hat 3 Änderungen aus dem Boulderführer übernommen')
  })

  it('counts a batch the scan read as its newest event by the events it stands for', async () => {
    const newest = event({ batch: 'b1', batchSize: 2000, id: 400 })
    const other = event({ batch: 'b2', batchSize: 700, createdAt: new Date('2026-07-01T10:00:00Z'), id: 401 })

    expect(await digestCopy([newest, other], names(), 'en')).toEqual({
      body: 'and 700 more updates',
      title: 'Anna imported 2,000 changes from the guidebook',
    })
  })

  it('says one change for a batch of one', async () => {
    const lone = await digestCopy([event({ batch: 'b1', batchSize: 1, id: 500 })], names(), 'en')

    expect(lone?.title).toBe('Anna imported 1 change from the guidebook')
  })

  it('names the climber a deleted ascent recorded', async () => {
    const metadata = stringifyDeletedAscent({ climberFk: 42, climberName: 'Mara' })
    const gone = event({
      ascentFk: 999999999,
      metadata,
      parentId: routeId,
      parentType: 'route',
      routeFk: null,
      verb: 'delete',
    })

    expect((await digestCopy([gone], names(), 'en'))?.title).toContain('Mara’s ascent')
  })

  /** A deleted entity has no row left to name it, and the sentence still has to be a sentence.
   *  Through the message rather than its English, so rewording the placeholder is a copy change
   *  and not a broken test. */
  it('falls back to the unnamed placeholder for an entity that is gone', async () => {
    const copy = await digestCopy([event({ routeFk: 999999999 })], names(), 'en')

    expect(copy?.title).toBe(`Anna added the route ${m.common_unnamed({}, { locale: 'en' })}`)
  })

  /**
   * A deletion still names what it deleted, which is now free: anything old enough to be worth a
   * digest soft-deletes, so the row is still there to be named. Under the old shape the name
   * survived only in `oldValue`, and a select that forgot that column announced every deletion
   * with the unnamed placeholder.
   */
  /** A reorder is the area's event with rows naming each moved block; the push names the area. */
  it('says a block reorder in the area it happened in', async () => {
    const reorder = event({
      areaFk: areaId,
      changedBlockFk: blockId,
      changedColumn: `order:${blockId}`,
      metadata: BLOCK_ORDER_METADATA,
      parentId: null,
      parentType: null,
      routeFk: null,
      verb: 'update',
    })

    expect((await digestCopy([reorder], names(), 'en'))?.title).toBe('Anna reordered the blocks in Klein Ilsetal')
    expect((await digestCopy([reorder], names(), 'de'))?.title).toBe(
      'Anna hat die Blöcke in Klein Ilsetal neu sortiert',
    )
  })

  it('names what a deletion deleted', async () => {
    const copy = await digestCopy([event({ verb: 'delete' })], names(), 'en')

    expect(copy?.title).toBe('Anna deleted the route Kante direkt')
  })

  /**
   * The catalogue keys a logged ascent on the ascent TYPE, which is a column of the ascent rather
   * than of the event: without the join the cron makes, every send in a digest degrades to the
   * generic "added" sentence.
   */
  it('reads a send off the ascent type the cron joined', async () => {
    const copy = await digestCopy(
      [event({ ascentFk: 4242, ascentType: 'flash', parentId: routeId, parentType: 'route', routeFk: null })],
      names(),
      'en',
    )

    expect(copy?.title).toMatch(/flashed/i)
  })
})
