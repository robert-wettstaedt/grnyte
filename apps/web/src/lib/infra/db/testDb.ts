/**
 * The database bootstrap the RLS, guard and tenancy tests share.
 *
 * All three want the same three things: a superuser connection (RLS bypassed, so fixtures can be
 * created regardless of what the test is about), a way to skip the whole file when there is no
 * local database, and the seed users resolved from their emails. Kept in one place so the seed
 * login set and the auth-user join are defined once rather than once per test file.
 *
 * Not a test file itself, so vitest never picks it up; it is imported by the ones that are. Each
 * test file gets its own module instance (vitest isolates per file), so each owns its pool and is
 * free to `sql.end()` in `afterAll`.
 *
 * That last part is a fact about vitest, NOT about this module. Playwright runs its spec files in
 * one worker process, so they share this instance and the first `sql.end()` strands the rest: a
 * spec there wants its own {@link connect} pool plus {@link resolveSeedUsers}.
 */
import 'dotenv/config'
import { randomUUID } from 'node:crypto'
import type { TransactionSql } from 'postgres'
import { connect, deleteAccountRows, resolveSeedUsers, type SeedUser } from './testAccounts'

export const sql = connect()

/** False only when no `DATABASE_URL` is configured, so `npm test` still passes on a fresh clone.
 *  Every DB-backed suite guards on this with `describe.skipIf(!reachable)`.
 *
 *  A configured database that REFUSES (a full connection pool, a stopped container) throws here
 *  instead of skipping: a skip exits 0, so swallowing it reported a green suite that ran nothing. */
export const reachable = process.env.DATABASE_URL != null && process.env.DATABASE_URL !== ''
if (reachable) {
  await sql`select 1`
}

export type { SeedUser } from './testAccounts'

const ROLLBACK = new Error('rollback')

/**
 * An account that belongs to one suite and nothing else, created on the spot.
 *
 * The four seed logins are shared, which is fine for a test that only reads them or writes rows
 * it deletes again. It is not fine for a test that COUNTS what an account owns: half a dozen
 * suites insert regions as one seed user or another, vitest runs their files in parallel, and a
 * count taken in one file changes under it while another file writes. That is what made the
 * region-cap test fail in full runs and pass on its own, and no seed account was free to move
 * it to.
 *
 * `label` only has to be unique per suite; the row itself is made unique with a fresh uuid.
 * Pair every call with {@link dropThrowawayUser} in `afterAll`.
 */
export async function createThrowawayUser(label: string): Promise<SeedUser> {
  const email = `__throwaway_${label}_${crypto.randomUUID()}@grnyte.test`

  const [auth] = await sql<{ id: string }[]>`
    insert into auth.users (id, email) values (gen_random_uuid(), ${email}) returning id`
  const [user] = await sql<{ id: number }[]>`
    insert into public.users (auth_user_fk, username) values (${auth.id}, ${email}) returning id`

  return { authId: auth.id, email, userId: user.id }
}

/** Delete a {@link seedRegion} region and the guidebook a suite built in it, leaves first so no
 *  foreign key refuses: topo lines, topos, files, events, routes, blocks, areas (deepest first). */
export async function dropGuidebookRegion(regionId: number): Promise<void> {
  await sql`delete from public.topo_routes where region_fk = ${regionId}`
  await sql`delete from public.topos where region_fk = ${regionId}`
  await sql`delete from public.files where region_fk = ${regionId}`
  await sql`delete from public.events where region_fk = ${regionId}`
  await sql`delete from public.routes where region_fk = ${regionId}`
  await sql`update public.blocks set geolocation_fk = null where region_fk = ${regionId}`
  await sql`delete from public.geolocations where region_fk = ${regionId}`
  await sql`delete from public.blocks where region_fk = ${regionId}`
  while (
    (
      await sql`delete from public.areas a where a.region_fk = ${regionId}
      and not exists (select 1 from public.areas c where c.parent_fk = a.id) returning id`
    ).length > 0
  ) {
    // Leaves until none are left: a nested tree empties one level per pass.
  }
  await sql`delete from public.region_members where region_fk = ${regionId}`
  await sql`delete from public.regions where id = ${regionId}`
}

/** Remove a {@link createThrowawayUser} account. Anything it still owns is its suite's to clean
 *  up first: this deliberately does not cascade, so a leak fails loudly rather than silently
 *  taking rows with it. */
export async function dropThrowawayUser(user: SeedUser): Promise<void> {
  await sql`delete from public.users where id = ${user.userId}`
  await sql`delete from auth.users where id = ${user.authId}`
}

/** Runs `fn` in a transaction that is always rolled back, so no fixture outlives its test. */
export async function rolledBack(fn: (tx: TransactionSql) => Promise<void>): Promise<void> {
  try {
    await sql.begin(async (tx) => {
      await fn(tx)
      throw ROLLBACK
    })
  } catch (error) {
    if (error !== ROLLBACK) throw error
  }
}

/** A sector and one block in it, named `__<label>_sector__` and `__<label>_block__`. */
export async function seedBlock(
  regionId: number,
  userId: number,
  label: string,
): Promise<{ areaId: number; blockId: number }> {
  const [area] = await sql<{ id: number }[]>`
    insert into public.areas (name, type, region_fk, created_by)
    values (${`__${label}_sector__`}, 'sector', ${regionId}, ${userId}) returning id`
  const [block] = await sql<{ id: number }[]>`
    insert into public.blocks (name, area_fk, region_fk, created_by, "order")
    values (${`__${label}_block__`}, ${area.id}, ${regionId}, ${userId}, 0) returning id`
  return { areaId: area.id, blockId: block.id }
}

/** The providers of the account's GoTrue identities, sorted. */
export const identityProviders = async (authId: string): Promise<string[]> =>
  (
    await sql<{ provider: string }[]>`select provider from auth.identities where user_id = ${authId} order by provider`
  ).map((row) => row.provider)

/** Confirms a {@link createThrowawayUser} account and leaves it one provider identity, as a provider sign-up does. */
export async function makeProviderOnly(user: SeedUser, provider: 'apple' | 'google'): Promise<void> {
  await sql.begin(async (tx) => {
    await tx`update auth.users set email_confirmed_at = now() where id = ${user.authId}`
    await tx`select set_config('grnyte.auth_user_created', ${user.authId}, true)`
    await tx`delete from auth.identities where user_id = ${user.authId}`
    await tx`insert into auth.identities (user_id, provider, provider_id, identity_data)
      values (${user.authId}, ${provider}, ${crypto.randomUUID()}, ${tx.json({ email: user.email })})`
  })
}

/** A seed user made an active `region_user` of `regionId`. */
export async function seedMember(regionId: number, email: string): Promise<SeedUser> {
  const { member } = await seedUsers({ member: email })
  await sql`
    insert into public.region_members (region_fk, user_fk, auth_user_fk, role, is_active)
    values (${regionId}, ${member.userId}, ${member.authId}, 'region_user', true)`
  return member
}

/**
 * A region owned by one seed login, with that login already a member at `role`.
 *
 * Two dozen suites open with the same three inserts. Kept here so a schema change to
 * `region_members` lands once, and so what a suite actually sets up stays readable as the rows
 * it adds underneath.
 *
 * `name` only has to be unique across suites that run together; the usual `__<suite>_region__`
 * is enough. Delete the region in `afterAll` as before: this does not register any cleanup.
 */
export async function seedRegion(
  name: string,
  role: 'region_admin' | 'region_maintainer' | 'region_user' = 'region_maintainer',
  email = 'maintainer@grnyte.rocks',
): Promise<{ regionId: number; user: SeedUser }> {
  const { user } = await seedUsers({ user: email })

  const [region] = await sql<{ id: number }[]>`
    insert into public.regions (name, created_by) values (${name}, ${user.userId}) returning id`

  await sql`
    insert into public.region_members (region_fk, user_fk, auth_user_fk, role, is_active)
    values (${region.id}, ${user.userId}, ${user.authId}, ${role}, true)`

  return { regionId: region.id, user }
}

/** Two regions with one active member each, for tenancy suites: the insider's region first. */
export async function seedTwoRegions(
  names: [string, string],
  insider: SeedUser,
  outsider: SeedUser,
  insiderRole: 'region_admin' | 'region_user' = 'region_admin',
): Promise<[number, number]> {
  const [[a], [b]] = [
    await sql<{ id: number }[]>`
      insert into public.regions (name, created_by, max_members) values (${names[0]}, ${insider.userId}, 10) returning id`,
    await sql<{ id: number }[]>`
      insert into public.regions (name, created_by, max_members) values (${names[1]}, ${outsider.userId}, 10) returning id`,
  ]
  await sql`
    insert into public.region_members (region_fk, role, is_active, auth_user_fk, user_fk) values
      (${a.id}, ${insiderRole}, true, ${insider.authId}, ${insider.userId}),
      (${b.id}, 'region_admin', true, ${outsider.authId}, ${outsider.userId})`
  return [a.id, b.id]
}

/** {@link resolveSeedUsers} on this module's pool, which is what every vitest suite wants. */
export async function seedUsers<K extends string>(emails: Record<K, string>): Promise<Record<K, SeedUser>> {
  return resolveSeedUsers(sql, emails)
}

/** Older than this, a tagged fixture belongs to a run that died, never to one still going. */
const STALE_FIXTURE_MS = 60 * 60 * 1000

/**
 * Tags one run's fixture addresses. Overlapping runs never share a name, and the time in the tag
 * lets a later run clear what a crashed one left behind ({@link deleteStaleFixtureAccounts}).
 */
export const fixtureRun = (): string => `${Date.now()}x${randomUUID().slice(0, 6)}`

/** Deletes accounts whose address starts with `prefix` and whose run tag is over an hour old. */
export async function deleteStaleFixtureAccounts(prefix: string): Promise<void> {
  const stale = await sql<{ id: string }[]>`
    select id from auth.users
    where starts_with(email, ${prefix})
      and substring(email from '([0-9]{13})x')::bigint < ${Date.now() - STALE_FIXTURE_MS}`
  const ids = stale.map((row) => row.id)
  await deleteAccountRows(sql, ids)
  await sql`delete from auth.users where id = any(${ids}::uuid[])`
}
