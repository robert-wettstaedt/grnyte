import { moveAreas } from '$lib/entities/guidebook/area/write/writes'
import { moveBlocks } from '$lib/entities/guidebook/block/write/writes'
import { moveRoutes } from '$lib/entities/guidebook/route/write/writes'
import type { MutationResult } from '$lib/infra/remote/access/mutation'
import { m } from '$lib/paraglide/messages'
import { getPowerSync } from '$lib/sync/powersync/db/db.svelte'
import { undoOfQueued } from '$lib/sync/write/writeResult'
import { toaster, withUndo } from '$lib/ui/context/toast/toast'
import { areasMove, blocksMove, MOVE_UNDO_MS, routesMove } from '@grnyte/shared/entities/device/moveBack'
import { moveTopoLines } from '@grnyte/shared/entities/device/offBlockLines'
import type { MergeKind } from '@grnyte/shared/entities/guidebook/merge/sides'

export type MoveKind = MergeKind

/** Move, then offer Undo, which moves each row back to where it was: the device's word until the server answers. */
export async function moveWithUndo(
  kind: MoveKind,
  selected: readonly number[],
  to: null | number,
  destination: string,
) {
  // A plain copy: a $state selection arrives as a proxy, and Zero freezes mutation arguments.
  const ids = [...selected]
  const db = getPowerSync()
  const message = m.moves_moved({ name: destination })
  /** Queued, the move answers what the device showed before it. */
  const asQueued = <T>(pending: Promise<MutationResult<T>>, before: T) =>
    pending.then((result) => undoOfQueued(result, before))

  if (kind === 'routes') {
    const { args, back, before, gone } = await routesMove(db, ids, to!, await moveTopoLines(db, ids, to!))
    return withUndo(asQueued(moveRoutes(args), before), {
      duration: MOVE_UNDO_MS,
      message,
      onUndo: async (answer, writeId) => {
        const ways = back(answer, writeId)
        if (ways == null) return void toaster.create({ title: m.moves_undoLinesGone(), type: 'info' })
        for (const args of ways) await moveRoutes(args)
      },
      // The lines a move removed are gone; moving back would not restore them.
      undoable: ({ linesRemoved }) => linesRemoved === 0 && !gone,
    })
  }
  if (kind === 'blocks') {
    const { args, back, before, gone } = await blocksMove(db, ids, to!)
    return withUndo(asQueued(moveBlocks(args), before), {
      duration: MOVE_UNDO_MS,
      message,
      onUndo: async (answer, writeId) => {
        for (const args of back(answer, writeId)) await moveBlocks(args)
      },
      undoable: () => !gone,
    })
  }
  const { args, back, before, gone } = await areasMove(db, ids, to)
  return withUndo(asQueued(moveAreas(args), before), {
    duration: MOVE_UNDO_MS,
    message,
    onUndo: async (answer, writeId) => {
      for (const args of back(answer, writeId)) await moveAreas(args)
    },
    undoable: () => !gone,
  })
}
