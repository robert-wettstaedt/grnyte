import { moveAreas } from '$lib/entities/guidebook/area/write/writes'
import { moveBlocks } from '$lib/entities/guidebook/block/write/writes'
import type { MergeKind } from '$lib/entities/guidebook/merge/model/sides'
import { moveTopoLines } from '$lib/entities/guidebook/route/model/offBlockLines'
import { moveRoutes } from '$lib/entities/guidebook/route/write/writes'
import { offBlockLinesFingerprint } from '$lib/entities/guidebook/topo/editor/fingerprint'
import type { MutationResult } from '$lib/infra/remote/access/mutation'
import { m } from '$lib/paraglide/messages'
import { getPowerSync } from '$lib/sync/powersync/db/db.svelte'
import { undoOfQueued } from '$lib/sync/write/writeResult'
import { toaster, withUndo } from '$lib/ui/context/toast/toast'
import { moveNames } from '@grnyte/shared/entities/device/deviceMoves'

export type MoveKind = MergeKind

// A move keeps the reader on the same screen, so its Undo need not wait for them to find it.
const MOVE_UNDO_MS = 10_000

type Id = number | string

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
  // Each row back under its old parent, where the move put it under `parent`.
  const was = <P>(rows: Id[], parent: P) => Object.fromEntries(rows.map((id) => [id, parent]))

  if (kind === 'routes') {
    const names = await moveNames(db, 'routes', ids, to!)
    const moved = moveRoutes({
      blockId: names.to,
      routeIds: names.ids,
      topoLines: await moveTopoLines(db, ids, to!),
      was: names.was,
    })
    const before = { linesRemoved: 0, previous: names.ids.map((id) => ({ blockId: names.was[id], id })) }
    return withUndo(asQueued(moved, before), {
      duration: MOVE_UNDO_MS,
      message,
      onUndo: async ({ linesRemoved, previous }, writeId) => {
        // Sent before the Undo, and the server took lines off: moving back would not bring them.
        if (linesRemoved > 0) return void toaster.create({ title: m.moves_undoLinesGone(), type: 'info' })
        for (const [blockId, rows] of groupBy(previous, (row) => row.blockId)) {
          const routeIds = rows.map((row) => row.id)
          await moveRoutes({
            blockId,
            routeIds,
            topoLines: offBlockLinesFingerprint([]),
            undoes: writeId,
            was: was(routeIds, names.to),
          })
        }
      },
      // The lines a move removed are gone; moving back would not restore them.
      undoable: ({ linesRemoved }) => linesRemoved === 0 && !names.gone,
    })
  }
  if (kind === 'blocks') {
    const names = await moveNames(db, 'blocks', ids, to!)
    const mine = new Set<Id>([...ids, ...names.ids])
    const moved = moveBlocks({ areaId: names.to, blockIds: names.ids, was: names.was })
    return withUndo(asQueued(moved, { previous: names.orders }), {
      duration: MOVE_UNDO_MS,
      message,
      onUndo: async ({ previous }, writeId) => {
        for (const { areaId, order } of previous) {
          const blockIds = order.filter((id) => mine.has(id))
          await moveBlocks({ areaId, blockIds, restoreOrder: order, undoes: writeId, was: was(blockIds, names.to) })
        }
      },
      undoable: () => !names.gone,
    })
  }
  const names = await moveNames(db, 'areas', ids, to)
  const moved = moveAreas({ areaIds: names.ids, parentId: names.to, was: names.was })
  const before = { previous: names.ids.map((id) => ({ id, parentId: names.was[id] })) }
  return withUndo(asQueued(moved, before), {
    duration: MOVE_UNDO_MS,
    message,
    onUndo: async ({ previous }, writeId) => {
      for (const [parentId, rows] of groupBy(previous, (row) => row.parentId)) {
        const areaIds = rows.map((row) => row.id)
        await moveAreas({ areaIds, parentId, undoes: writeId, was: was(areaIds, names.to) })
      }
    },
    undoable: () => !names.gone,
  })
}

function groupBy<T, K>(rows: T[], key: (row: T) => K) {
  const groups = new Map<K, T[]>()
  for (const row of rows) {
    const k = key(row)
    const group = groups.get(k)
    if (group) group.push(row)
    else groups.set(k, [row])
  }
  return groups
}
