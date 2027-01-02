import { areaMergeQueue } from '@grnyte/shared/entities/guidebook/area/queue'
import { blockMergeQueue } from '@grnyte/shared/entities/guidebook/block/queue'
import { mergeArgs, type MergeKind, type MergeSide } from '@grnyte/shared/entities/guidebook/merge/sides'
import { routeMergeQueue } from '@grnyte/shared/entities/guidebook/route/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { saveQueued, type Saved, type SavingForm } from '../../forms/actions/saveQueued'

export type Choice = 'source' | 'survivor'

export interface Merge {
  /** Whose value stays, for each field that was asked about. */
  chosen: Record<string, Choice>
  kind: MergeKind
  source: MergeSide
  survivor: MergeSide
  /** As `readCounts` gave it. */
  topoLines: string
}

/** Stores the merge on the device, which shows it at once, and waits a moment for the server. */
export function saveMerge(
  db: AbstractPowerSyncDatabase,
  account: string,
  { chosen, kind, source, survivor, topoLines }: Merge,
  form: SavingForm,
): Promise<Saved> {
  // Values, not sides: the server writes what was on screen, whatever synced since.
  const values = Object.fromEntries(
    Object.entries(chosen).map(([key, side]) => [key, (side === 'source' ? source : survivor).fields[key]]),
  )
  const args = mergeArgs(kind, source, survivor, values)
  if (kind === 'areas') return saveQueued(db, { account, args, entry: areaMergeQueue, name: 'areas.merge' }, form)
  if (kind === 'blocks') return saveQueued(db, { account, args, entry: blockMergeQueue, name: 'blocks.merge' }, form)
  const route = { ...args, topoLines }
  return saveQueued(db, { account, args: route, entry: routeMergeQueue, name: 'routes.merge' }, form)
}
