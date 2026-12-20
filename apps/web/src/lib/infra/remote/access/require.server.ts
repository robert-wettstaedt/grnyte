import { APP_PERMISSION_ADMIN } from '$lib/auth/session'
import { formError, type FormMessage } from '$lib/components/forms/validation/schemas'
import type * as schema from '$lib/infra/db/schema/schema'
import { areas, blocks, routes } from '$lib/infra/db/schema/schema'
import { error, invalid } from '@sveltejs/kit'
import { and, eq, getTableName, isNotNull, sql, type SQL } from 'drizzle-orm'
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core'
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js'

/** The row an arg names: by serial, or by the device uuid it was made under. */
export const byIdOrUuid = (table: { id: PgColumn; uuid: PgColumn }, id: number | string): SQL =>
  typeof id === 'number' ? eq(table.id, id) : eq(table.uuid, id)

type Owned = { createdBy: null | number; regionFk: number }

/** A delete sent again after its write id expired: whether `target` is already deleted, soft or (by uuid) hard. Gated
 *  by `allow` on the stored row, or on the region and creator of the retired uuid; refused as `notFound` otherwise. */
export async function deletedBefore(
  db: PostgresJsDatabase<typeof schema>,
  table: PgTable & { createdBy: PgColumn; deletedAt: PgColumn; id: PgColumn; regionFk: PgColumn; uuid: PgColumn },
  target: number | string,
  allow: (row: Owned) => boolean,
  notFound: FormMessage,
): Promise<boolean> {
  const [soft] = await db
    .select({ createdBy: table.createdBy, regionFk: table.regionFk })
    .from(table as PgTable)
    .where(and(byIdOrUuid(table, target), isNotNull(table.deletedAt)))
  const [gone] =
    soft != null || typeof target === 'number'
      ? []
      : await db.execute<{ created_by: null | number; region_fk: number }>(
          sql`select region_fk, created_by from public.retired_uuid_owner(${getTableName(table)}, ${target}::uuid)`,
        )
  const owner = (soft as Owned | undefined) ?? (gone && { createdBy: gone.created_by, regionFk: gone.region_fk })
  if (owner == null) return false
  if (!allow(owner)) error(404, notFound)
  return true
}

/** A resent create: the caller's row made under `uuid`, or a refusal as `notFound` for anyone else's. */
export async function madeBefore(
  db: PostgresJsDatabase<typeof schema>,
  table: PgTable & { createdBy: PgColumn; id: PgColumn; uuid: PgColumn },
  uuid: string | undefined,
  userId: number,
  notFound: FormMessage,
) {
  if (uuid == null) return undefined
  const [made] = await db
    .select({ createdBy: table.createdBy, id: table.id })
    .from(table as PgTable)
    .where(eq(table.uuid, uuid))
  if (made == null) return undefined
  if (made.createdBy !== userId) invalid(notFound)
  return { data: { id: made.id as number } }
}

/** Whether a row a queued move names was moved by someone else first: under neither the parent the device saw
 *  (`was`, by serial or uuid) nor the destination. A row `was` leaves out counts as moved. */
export async function movedFirst(
  db: PostgresJsDatabase<typeof schema>,
  parents: PgTable & { id: PgColumn; uuid: PgColumn },
  stored: null | number,
  destination: null | number,
  was: null | number | string | undefined,
): Promise<boolean> {
  if (stored === destination) return false
  if (was === undefined) return true
  return stored !== (was == null ? null : await serialOf(db, parents, was))
}

/** The serial of the row an arg names, or undefined when no row has that uuid. */
export async function serialOf(
  db: PostgresJsDatabase<typeof schema>,
  table: PgTable & { id: PgColumn; uuid: PgColumn },
  id: number | string,
): Promise<number | undefined> {
  if (typeof id === 'number') return id
  const [row] = await db
    .select({ id: table.id })
    .from(table as PgTable)
    .where(eq(table.uuid, id))
  return row?.id as number | undefined
}

/** A create naming a retired uuid (`GU001`, `0159_device_uuids.sql`) is refused as `notFound`. */
export const refuseRetired =
  (notFound: FormMessage) =>
  (cause: unknown): never => {
    if ([cause, Object(cause).cause].some((e) => Object(e).code === 'GU001')) invalid(notFound)
    throw cause
  }

/** A create's insert under its device uuid: a copy that committed first answers as {@link madeBefore}, a retired uuid
 *  as {@link refuseRetired}. */
export async function insertOnce<T extends PgTable & { createdBy: PgColumn; id: PgColumn; uuid: PgColumn }>(
  db: PostgresJsDatabase<typeof schema>,
  table: T,
  values: T['$inferInsert'] & { createdBy: number; uuid?: string },
  notFound: FormMessage,
  refuse: (message: FormMessage) => never,
): Promise<{ data: { id: number } } | { row: T['$inferSelect'] }> {
  // Every caller passes an object literal naming the columns, so they stay readable there.
  // eslint-disable-next-line no-restricted-syntax
  const [row] = await db
    .insert(table)
    .values(values)
    .onConflictDoNothing({ target: table.uuid })
    .returning()
    .catch(refuseRetired(notFound))
  if (row != null) return { row }
  return (await madeBefore(db, table, values.uuid, values.createdBy, notFound)) ?? refuse(notFound)
}

/**
 * The app-admin gate for the handlers RLS cannot express: they have no region to hang a policy on,
 * so they read through the privileged client and this check is the only thing in front of it.
 * Takes the permissions, so a caller that already resolved them does not resolve them twice.
 */
export function requireAppAdmin(userPermissions: App.Permission[] | undefined): void {
  if (!userPermissions?.includes(APP_PERMISSION_ADMIN)) {
    error(403, formError('form_noPermission'))
  }
}

/**
 * A hard-delete Undo's client-sent id, accepted only if its sequence already issued it (`0135`):
 * an id past the sequence would be taken from every region's future inserts.
 */
export async function requireIssuedId(
  db: PostgresJsDatabase<typeof schema>,
  entity: 'areas' | 'blocks' | 'routes',
  id: number,
  notFound: FormMessage,
): Promise<void> {
  const [row] = await db.execute<{ issued: boolean }>(sql`select public.id_was_issued(${entity}, ${id}) as issued`)
  if (row?.issued !== true) {
    error(404, notFound)
  }
}

const RESTORABLE = { areas, blocks, routes }

/**
 * A hard restore whose insert found its id taken: a replay only if that row sits where this restore
 * put it (`ownedBy`), so the answer never confirms a stranger's row. 404 otherwise.
 */
export async function assertReplayedRestore(
  db: PostgresJsDatabase<typeof schema>,
  kind: keyof typeof RESTORABLE,
  id: number,
  ownedBy: SQL,
  notFound: FormMessage,
): Promise<void> {
  const table = RESTORABLE[kind]
  const [existing] = await db
    .select({ id: table.id })
    .from(table)
    .where(and(eq(table.id, id), ownedBy))
    .limit(1)
  if (existing == null) {
    error(404, notFound)
  }
}

/**
 * Load an entity, then gate on it. The permission predicate is handed the FETCHED ROW, so the
 * subject of the check can only ever be stored data, never request input. Passing a request-derived
 * object to a gate (as the area edit, the favorite toggle and `finalizeImage` each once did, letting a
 * caller name their own region) is not expressible through this seam.
 *
 * For `command` / `authedCommand` handlers: 404 then 403, both via `error`. See {@link requireRowForm}
 * for the `form` variant, which reports through `invalid` instead.
 *
 * `notFound` is a {@link FormMessage}, so it has to be a wrapped key, not a raw literal.
 *
 *     const block = await requireRow(
 *       () => db.query.blocks.findFirst({ where: eq(blocks.id, id) }),
 *       (row) => canDeleteBlock(userRegions, user.id, row),
 *       formError('blocks_notFound'),
 *     )
 */
export async function requireRow<T>(
  load: () => Promise<T | undefined>,
  allow: (row: T) => boolean,
  notFound: FormMessage,
): Promise<T> {
  const row = await load()
  if (row == null) {
    error(404, notFound)
  }
  if (!allow(row)) {
    error(403, formError('form_noPermission'))
  }
  return row
}

/**
 * {@link requireRow} for a form's write: refuses through `invalid`, so a mutator answers a form-level
 * refusal (`details.field` null) rather than a status.
 */
export async function requireRowForm<T>(
  load: () => Promise<T | undefined>,
  allow: (row: T) => boolean,
  notFound: FormMessage,
): Promise<T> {
  const row = await load()
  if (row == null) {
    invalid(notFound)
  }
  if (!allow(row)) {
    invalid(formError('form_noPermission'))
  }
  return row
}
