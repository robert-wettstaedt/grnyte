import { mergeTopoLines } from '@grnyte/shared/entities/device/offBlockLines'
import { devicePreview, type MergePreview } from '@grnyte/shared/entities/guidebook/merge/preview'
import type { MergeKind } from '@grnyte/shared/entities/guidebook/merge/sides'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { ANSWER_WAIT_MS } from '../../forms/actions/saveQueued'
import { isOffline } from '../../sync/read/offline'
import { caughtUp } from '../../sync/write/caughtUp'

/** `topoLines`: the fingerprint of the lines that were counted, which a route's merge sends. */
export type Counted = MergePreview & { topoLines: string }

export type Gone = 'source' | 'survivor'

/**
 * What the merge carries over, as the device holds it, or which side is gone. `again`: after a refusal, when the
 * device still shows the merge until a whole checkpoint is here. A block comes back before its routes.
 */
export async function readCounts(
  db: AbstractPowerSyncDatabase,
  { kind, sourceId, survivorId }: { kind: MergeKind; sourceId: number; survivorId: number },
  again: boolean,
): Promise<Counted | Gone> {
  if (again) await caughtUp(db, ANSWER_WAIT_MS)
  return db.readTransaction(async (tx) => {
    const source = await tx.getOptional(`select 1 from ${kind} where nid = ?`, [sourceId])
    if (source == null) {
      if (isOffline(db.currentStatus)) throw new Error('[merge] the source is not back yet')
      return 'source'
    }
    if ((await tx.getOptional(`select 1 from ${kind} where nid = ?`, [survivorId])) == null) return 'survivor'
    const counts = await devicePreview(tx, { kind, sourceId, survivorId })
    return { ...counts, topoLines: kind === 'routes' ? await mergeTopoLines(tx, sourceId, survivorId) : '' }
  })
}
