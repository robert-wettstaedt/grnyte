import { areasMove, blocksMove, routesMove } from '@grnyte/shared/entities/device/moveBack'
import { offBlockLinesFingerprint, type OffBlockLine } from '@grnyte/shared/entities/device/offBlockLines'
import { pinAnswer, releaseAnswer, undoSnapshot } from '@grnyte/shared/entities/device/undo'
import { areaMoveQueue } from '@grnyte/shared/entities/guidebook/area/queue'
import { blockMoveQueue } from '@grnyte/shared/entities/guidebook/block/queue'
import { routeMoveQueue } from '@grnyte/shared/entities/guidebook/route/queue'
import { enqueue, type QueueEntry } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import type { Moving } from '../rules'

export interface Stored {
  /** Lets go of the server's answer, once no Undo is offered any more. */
  release: () => Promise<unknown>
  /** Left out where the old parent is gone. */
  undo?: () => Promise<Undone>
}

interface Move {
  /** The lines a route leaves behind, as the person was asked about them. */
  lines: OffBlockLine[]
  moving: Pick<Moving, 'id' | 'kind'>
  /** The new parent; null is the top level, for an area only. */
  to: null | number
}

interface Plan<Args, Before> {
  args: Args
  back: (from: Before, undoes: string) => Args[] | null
  before: Before
  gone: boolean
}

/** `lines-gone`: the server took topo lines off, which moving back would not bring. */
type Undone = 'done' | 'lines-gone'

/** Stores a move on the device, which shows it at once and sends it when it can, as the PWA's `moveWithUndo`. */
export async function storeMove(
  db: AbstractPowerSyncDatabase,
  account: string,
  { lines, moving: { id, kind }, to }: Move,
): Promise<Stored> {
  const store = async <Args, Before>(
    name: string,
    entry: QueueEntry<Args>,
    { args, back, before, gone }: Plan<Args, Before>,
  ): Promise<Stored> => {
    const writeId = await enqueue(db, name, entry, args, account)
    if (gone || !(await kept(db, writeId))) return { release: async () => undefined }
    return {
      release: () => releaseAnswer(db, writeId),
      undo: async () => {
        const from = await undoSnapshot(db, writeId, before)
        // A refused move changed nothing.
        if (from == null) return 'done'
        const ways = back(from, writeId)
        if (ways == null) return 'lines-gone'
        for (const way of ways) await enqueue(db, name, entry, way, account)
        return 'done'
      },
    }
  }

  if (kind === 'area') return store('areas.move', areaMoveQueue, await areasMove(db, [id], to))
  if (to == null) throw new Error(`[move] a ${kind} needs a parent`)
  if (kind === 'block') return store('blocks.move', blockMoveQueue, await blocksMove(db, [id], to))
  return store('routes.move', routeMoveQueue, await routesMove(db, [id], to, offBlockLinesFingerprint(lines)))
}

/** Keeps the answer for an Undo. The move is stored by now, so a failure here only takes the Undo. */
const kept = (db: AbstractPowerSyncDatabase, writeId: string) =>
  pinAnswer(db, writeId).then(
    () => true,
    (cause: unknown) => {
      console.error('[move] no undo', cause)
      return false
    },
  )
