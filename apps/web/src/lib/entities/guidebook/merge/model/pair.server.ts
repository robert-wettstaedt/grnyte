import { fieldEdit } from '$lib/components/forms/seed/was'
import { formError, type FormMessage } from '$lib/components/forms/validation/schemas'
import { lastChanges } from '$lib/entities/feed/event/emit/event.server'
import type { Context } from '$lib/infra/remote/access/authed.server'
import { requireRow } from '$lib/infra/remote/access/require.server'
import { conflicts } from '@grnyte/shared/entities/device/mergeFields'
import type { MergeKind } from '@grnyte/shared/entities/guidebook/merge/sides'
import type { Conflict } from '@grnyte/shared/queue/queue'
import { error } from '@sveltejs/kit'
import { lockPair } from '../write/repoint.server'

export type MergeRefuse = (message: FormMessage, field?: string, conflicts?: Conflict[]) => never
type Side = { id: number; mergedInto: null | number; regionFk: number }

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
  // A deleted side fails the lock too, so a source deleted or merged elsewhere answers not found.
  if (!(await lockPair(db, kind, source.id, survivor.id))) error(409, notFound)
  return { source, survivor }
}

/** Refuses a queued merge when a survivor field its patch overwrites changed since the device showed it (`was`). */
export async function refuseChangedSurvivor(
  db: Context['db'],
  kind: MergeKind,
  survivor: Record<string, unknown> & { id: number },
  patch: Record<string, unknown>,
  was: Record<string, unknown>,
  refuse: MergeRefuse,
) {
  const { conflicting } = fieldEdit(survivor, patch, was)
  if (conflicting.length === 0) return
  refuse(
    formError('queued_fieldChanged'),
    conflicting[0],
    await lastChanges(db, { id: survivor.id, type: TYPE[kind] }, conflicting),
  )
}

/** Refuses a queued merge when a source field became a conflict the device never asked about: nobody chose, so keeping
 *  the survivor's value would drop the source's unseen. */
export async function refuseNewConflicts(
  db: Context['db'],
  kind: MergeKind,
  { source, survivor }: { source: Record<string, unknown> & { id: number }; survivor: Record<string, unknown> },
  keys: readonly string[],
  answered: readonly string[],
  was: Record<string, unknown>,
  refuse: MergeRefuse,
) {
  const unasked = conflicts(survivor, source, keys).filter((key) => !answered.includes(key))
  if (unasked.length === 0) return
  refuse(
    formError('queued_fieldChanged'),
    unasked[0],
    await lastChanges(db, { id: source.id, type: TYPE[kind] }, unasked),
  )
}
