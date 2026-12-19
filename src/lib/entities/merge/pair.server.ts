import { formError, type FormMessage } from '$lib/forms/schemas'
import { fieldEdit, type Conflict } from '$lib/forms/was'
import type { Context } from '$lib/remote/authed.server'
import { requireRow } from '$lib/remote/require.server'
import { error } from '@sveltejs/kit'
import { lastChanges } from '../event/event.server'
import { lockPair } from './repoint.server'
import type { MergeKind } from './sides'

export type MergeRefuse = (message: FormMessage, field?: string, conflicts?: Conflict[]) => never
type Side = { deletedAt: Date | null; id: number; mergedInto: null | number; regionFk: number }

const TYPE = { areas: 'area', blocks: 'block', routes: 'route' } as const

/** Both sides of a merge, gated on their stored rows, deleted ones read too; `null` when the source already went into
 *  this survivor, or into what it was merged into since: a resend after its write id expired, answered applied. */
export async function mergePair<Row extends Side>(
  db: Context['db'],
  kind: MergeKind,
  find: (id: number | string) => Promise<Row | undefined>,
  { sourceId, survivorId }: { sourceId: number | string; survivorId: number | string },
  {
    canDelete,
    canEdit,
    notFound,
  }: { canDelete: (row: Row) => boolean; canEdit: (row: Row) => boolean; notFound: FormMessage },
): Promise<null | { source: Row; survivor: Row }> {
  const source = await requireRow(() => find(sourceId), canDelete, notFound)
  const survivor = await requireRow(
    () => find(survivorId),
    (row) => canEdit(row) && row.regionFk === source.regionFk && row.id !== source.id,
    notFound,
  )
  const into = source.mergedInto
  if (into != null && (into === survivor.id || into === survivor.mergedInto)) return null
  if (source.deletedAt != null || survivor.deletedAt != null) error(404, notFound)
  if (!(await lockPair(db, kind, source.id, survivor.id))) error(409, notFound)
  return { source, survivor }
}

/** Refuses a queued merge when a survivor field its patch overwrites changed since the device showed it (`was`). */
export async function refuseChangedSurvivor(
  db: Context['db'],
  kind: MergeKind,
  survivor: Record<string, unknown> & { id: number },
  patch: Record<string, unknown>,
  was: Record<string, unknown> | undefined,
  refuse: MergeRefuse,
) {
  if (was == null) return
  const { clashes } = fieldEdit(survivor, patch, was)
  if (clashes.length === 0) return
  refuse(
    formError('queued_fieldChanged'),
    clashes[0],
    await lastChanges(db, { id: survivor.id, type: TYPE[kind] }, clashes),
  )
}
