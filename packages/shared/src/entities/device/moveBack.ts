import { moveNames, type Reader } from '#entities/device/deviceMoves'
import { offBlockLinesFingerprint } from '#entities/device/offBlockLines'

/** A move keeps the person on the same screen, so its Undo need not wait for them to find it. */
export const MOVE_UNDO_MS = 10_000

type Id = number | string

/** What an Undo sends besides its rows: where the move put them, and the write it takes back. */
interface Moved<Parent> {
  to: Parent
  undoes: string | undefined
}

// A move as both apps send it: `args`, what an Undo starts from while the server has not answered (`before`), whether an
// old parent is `gone`, and the moves `back`.

export async function areasMove(db: Reader, ids: readonly number[], to: null | number) {
  const { gone, ids: areaIds, to: parentId, was } = await moveNames(db, 'areas', ids, to)
  const before: { previous: { id: Id; parentId: Id | null }[] } = {
    previous: areaIds.map((id) => ({ id, parentId: was[id] })),
  }
  return {
    args: { areaIds, parentId, was },
    back: ({ previous }: typeof before, undoes: string | undefined) => areasBack(previous, { to: parentId, undoes }),
    before,
    gone,
  }
}

export async function blocksMove(db: Reader, ids: readonly number[], to: number) {
  const { gone, ids: blockIds, orders, to: areaId, was } = await moveNames(db, 'blocks', ids, to)
  const before: { previous: { areaId: Id; order: Id[] }[] } = { previous: orders }
  // The server answers by number, the device by uuid.
  const moved = new Set<Id>([...ids, ...blockIds])
  return {
    args: { areaId, blockIds, was },
    back: ({ previous }: typeof before, undoes: string | undefined) =>
      blocksBack(previous, { moved, to: areaId, undoes }),
    before,
    gone,
  }
}

/** `topoLines`: the fingerprint of the lines the routes leave behind. `back` answers null once the server took some:
 *  moving back would not bring them. */
export async function routesMove(db: Reader, ids: readonly number[], to: number, topoLines: string) {
  const { gone, ids: routeIds, to: blockId, was } = await moveNames(db, 'routes', ids, to)
  const before: { linesRemoved: number; previous: { blockId: Id; id: Id }[] } = {
    linesRemoved: 0,
    previous: routeIds.map((id) => ({ blockId: was[id], id })),
  }
  return {
    args: { blockId, routeIds, topoLines, was },
    back: ({ linesRemoved, previous }: typeof before, undoes: string | undefined) =>
      linesRemoved > 0 ? null : routesBack(previous, { to: blockId, undoes }),
    before,
    gone,
  }
}

/** Each row back under its old parent, where the move put it under `to`. */
const was = <P>(ids: readonly Id[], to: P) => Object.fromEntries(ids.map((id) => [id, to]))

/** The moves that put areas back, one per old parent. */
export function areasBack(previous: readonly { id: Id; parentId: Id | null }[], { to, undoes }: Moved<Id | null>) {
  return byParent(previous, (row) => row.parentId).map(([parentId, areaIds]) => ({
    areaIds,
    parentId,
    undoes,
    was: was(areaIds, to),
  }))
}

/** The moves that put the blocks `moved` back, each area in the `order` it had. */
export function blocksBack(
  previous: readonly { areaId: Id; order: Id[] }[],
  { moved, to, undoes }: Moved<Id> & { moved: ReadonlySet<Id> },
) {
  return previous.map(({ areaId, order }) => {
    const blockIds = order.filter((id) => moved.has(id))
    return { areaId, blockIds, restoreOrder: order, undoes, was: was(blockIds, to) }
  })
}

/** The moves that put routes back, one per old block. Only for a move that removed no lines: these bring none back. */
export function routesBack(previous: readonly { blockId: Id; id: Id }[], { to, undoes }: Moved<Id>) {
  return byParent(previous, (row) => row.blockId).map(([blockId, routeIds]) => ({
    blockId,
    routeIds,
    topoLines: offBlockLinesFingerprint([]),
    undoes,
    was: was(routeIds, to),
  }))
}

function byParent<Row extends { id: Id }, Parent>(rows: readonly Row[], parentOf: (row: Row) => Parent) {
  const groups = new Map<Parent, Id[]>()
  for (const row of rows) groups.set(parentOf(row), [...(groups.get(parentOf(row)) ?? []), row.id])
  return [...groups]
}
