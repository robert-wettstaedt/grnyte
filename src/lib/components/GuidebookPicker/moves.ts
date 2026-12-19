import { moveAreas } from '$lib/entities/area/writes'
import { moveBlocks } from '$lib/entities/block/writes'
import { moveNames } from '$lib/entities/deviceMoves'
import type { MergeKind } from '$lib/entities/merge/sides'
import { moveTopoLines } from '$lib/entities/route/offBlockLines'
import { moveRoutes } from '$lib/entities/route/writes'
import { m } from '$lib/paraglide/messages'
import { getPowerSync } from '$lib/powersync/db.svelte'
import type { MutationResult } from '$lib/remote/mutation'
import { toaster, withUndo } from '$lib/state/toast/toast'
import { undoOfQueued } from '$lib/sync/writeResult'

export type MoveKind = MergeKind

// A move keeps the reader on the same screen, so its Undo need not wait for them to find it.
const MOVE_UNDO_MS = 10_000

type Id = number | string

/** Move, then offer Undo, which moves each row back to where it was: the device's word until the server answers. */
export async function moveWithUndo(
  kind: MoveKind,
  selected: readonly number[],
  to: null | number,
  topoLines: number,
  destination: string,
) {
  // A plain copy: a $state selection arrives as a proxy, and Zero freezes mutation arguments.
  const ids = [...selected]
  const db = getPowerSync()
  const names = await moveNames(db, kind, ids, to)
  const message = m.moves_moved({ name: destination })
  let writeId: string | undefined
  /** Queued, the move answers what the device showed before it; its Undo takes back the move by `writeId`. */
  const asQueued = <T>(pending: Promise<MutationResult<T>>, before: T) =>
    pending.then((result) => ((writeId = result.queued ? result.writeId : undefined), undoOfQueued(result, before)))
  // Each row back under its old parent, where the move put it under `names.to`.
  const was = (rows: Id[]) => Object.fromEntries(rows.map((id) => [id, names.to!]))
  const mine = new Set<Id>([...ids, ...names.ids])

  if (kind === 'routes') {
    // Both, the count for a server that predates the fingerprint.
    const known = { knownTopoLines: topoLines, topoLines: await moveTopoLines(db, ids, to!) }
    const moved = moveRoutes({
      blockId: names.to!,
      routeIds: names.ids,
      was: names.was as Record<string, string>,
      ...known,
    })
    const before = { linesRemoved: 0, previous: names.ids.map((id) => ({ blockId: names.was[id]!, id })) }
    return withUndo(asQueued(moved, before), {
      duration: MOVE_UNDO_MS,
      message,
      onUndo: async ({ linesRemoved, previous }) => {
        // Sent before the Undo, and the server took lines off: moving back would not bring them.
        if (linesRemoved > 0) return void toaster.create({ title: m.moves_undoLinesGone(), type: 'info' })
        for (const [blockId, rows] of groupBy(previous, (row) => row.blockId)) {
          const routeIds = rows.map((row) => row.id)
          await moveRoutes({ blockId, knownTopoLines: 0, routeIds, undoes: writeId, was: was(routeIds) })
        }
      },
      // The lines a move removed are gone; moving back would not restore them.
      undoable: ({ linesRemoved }) => linesRemoved === 0,
    })
  }
  if (kind === 'blocks') {
    const moved = moveBlocks({ areaId: names.to!, blockIds: names.ids, was: names.was as Record<string, string> })
    return withUndo(asQueued(moved, { previous: names.orders as { areaId: Id; order: Id[] }[] }), {
      duration: MOVE_UNDO_MS,
      message,
      onUndo: async ({ previous }) => {
        for (const { areaId, order } of previous) {
          const blockIds = order.filter((id) => mine.has(id))
          await moveBlocks({ areaId, blockIds, restoreOrder: order, undoes: writeId, was: was(blockIds) })
        }
      },
    })
  }
  const moved = moveAreas({ areaIds: names.ids, parentId: names.to, was: names.was })
  const before = { previous: names.ids.map((id) => ({ id, parentId: names.was[id] })) }
  return withUndo(asQueued(moved, before), {
    duration: MOVE_UNDO_MS,
    message,
    onUndo: async ({ previous }) => {
      for (const [parentId, rows] of groupBy(previous, (row) => row.parentId)) {
        const areaIds = rows.map((row) => row.id)
        await moveAreas({ areaIds, parentId, undoes: writeId, was: was(areaIds) })
      }
    },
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
