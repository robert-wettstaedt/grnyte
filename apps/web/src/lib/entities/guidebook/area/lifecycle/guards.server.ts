import { formError, type FormMessage } from '$lib/components/forms/validation/schemas'
import type { UserRegion } from '$lib/entities/membership/region/model/dto'
/**
 * The database-backed authorization for area mutations.
 *
 * `requireEditableArea` gates on the STORED row, so a submitted `regionFk` can never be the subject
 * of the permission check: the cross-region escalation `updateArea` once allowed.
 */
import * as schema from '$lib/infra/db/schema/schema'
import { areas, blocks, type Area } from '$lib/infra/db/schema/schema'
import { byIdOrUuid, requireRowForm } from '$lib/infra/remote/access/require.server'
import { canEditArea } from '@grnyte/shared/entities/guidebook/area/permissions'
import { and, eq, isNull } from 'drizzle-orm'
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js'

type Db = PostgresJsDatabase<typeof schema>

/** Why the parent `ref` of a create is not live: merged into another (named, never followed), else `notFound`. */
export async function goneParent(
  db: Db,
  table: typeof areas | typeof blocks,
  ref: number | string,
  notFound: FormMessage,
): Promise<FormMessage> {
  const [gone] = await db
    .select({ mergedInto: table.mergedInto, name: table.name })
    .from(table)
    .where(byIdOrUuid(table, ref))
  if (gone?.mergedInto == null) return notFound
  const [into] = await db.select({ name: table.name }).from(table).where(eq(table.id, gone.mergedInto))
  const params = { into: into?.name ?? '', name: gone.name }
  return table === blocks ? formError('blocks_merged', params) : formError('areas_parentMerged', params)
}

/**
 * Load a would-be child's parent and say where it sits relative to `regionFk`. A child must live in
 * its parent's region: createArea enforces this on create, and restoreArea re-checks it because the
 * undo snapshot is client-supplied: otherwise an area could be nested under a parent in a region
 * that can neither see nor moderate it. Returns the parent row (for the caller's own permission
 * check) and a status the caller maps to its own error shape (`invalid` for a form, `error` for a
 * command). `ok` with no parent when `parentFk` is null (a top-level area).
 */
export async function loadParentArea(
  db: Db,
  parentFk: null | number | string | undefined,
  regionFk: number,
): Promise<{ parent: Area | undefined; status: 'missing' | 'ok' | 'wrongRegion' }> {
  if (parentFk == null) {
    return { parent: undefined, status: 'ok' }
  }
  // Soft-deleted reads as missing: both callers create under it, and a dead parent strands the row.
  const parent = await db.query.areas.findFirst({
    where: and(byIdOrUuid(areas, parentFk), isNull(areas.deletedAt)),
  })
  if (parent == null) {
    return { parent: undefined, status: 'missing' }
  }
  return { parent, status: parent.regionFk === regionFk ? 'ok' : 'wrongRegion' }
}

/** Load an area for editing; `invalid` on a missing row, a null id, or an edit the caller may not make. */
export function requireEditableArea(db: Db, userRegions: UserRegion[], id: number | string | undefined) {
  return requireRowForm(
    () =>
      id == null
        ? Promise.resolve(undefined)
        : db.query.areas.findFirst({ where: and(byIdOrUuid(areas, id), isNull(areas.deletedAt)) }),
    (row) => canEditArea(userRegions, row),
    formError('areas_notFound'),
  )
}
