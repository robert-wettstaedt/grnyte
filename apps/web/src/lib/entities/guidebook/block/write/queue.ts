import * as z from '$lib/components/forms/validation/zod'
import { mergeBlocksOnDevice } from '$lib/entities/device/deviceMerges'
import { moveBlocksOnDevice, renumber } from '$lib/entities/device/deviceMoves'
import { writePin } from '@grnyte/shared/entities/guidebook/block/pin'
import { placeKey } from '@grnyte/shared/queue/keys'
import { deviceRefs, markPending, nidOf, type QueueEntry } from '@grnyte/shared/queue/queue'
import { describeRow, editEntry, mergeEntry, moveEntry, onDevice } from '@grnyte/shared/queue/subject'
import { mergeBlocksSchema, moveBlocksSchema, reorderBlocksSchema, setBlockGeolocationSchema } from '../model/dto'
import { reorderedSlots } from '../order/order'

/** The pin picker's move: the block's pin at once, a moved one keeping its estimate as the server does. */
export const blockGeolocationQueue: QueueEntry<z.input<typeof setBlockGeolocationSchema>> = {
  apply: async (tx, args) => {
    const { id, lat, long } = z.parse(setBlockGeolocationSchema, args)
    await markPending(tx, 'blocks', id)
    await writePin(tx, await nidOf(tx, 'blocks', id), { lat, long })
  },
  ...editEntry('blocks'),
}

/** A block move joins the device queue: the blocks show last in their new area at once, marked until uploaded. */
export const blockMoveQueue: QueueEntry<z.input<typeof moveBlocksSchema>> = {
  apply: (tx, args) => moveBlocksOnDevice(tx, z.parse(moveBlocksSchema, args)),
  ...moveEntry('blocks', 'blockIds', 'areaId'),
}

type Reorder = z.input<typeof reorderBlocksSchema>

/** A block reorder joins the device queue: the area shows its new order at once, marked until uploaded. */
export const blockReorderQueue: QueueEntry<Reorder> = {
  apply: async (tx, args) => {
    const { areaId, orderedIds } = z.parse(reorderBlocksSchema, args)
    const area = await nidOf(tx, 'areas', areaId)
    const stored = await tx.getAll<{ nid: number; uuid: string }>(
      'select nid, uuid from blocks where area_fk = ? and deleted_at is null order by "order", nid',
      [area],
    )
    const nid = new Map<number | string, number>(
      stored.flatMap((row) => [[row.nid, row.nid] as const, [row.uuid, row.nid] as const]),
    )
    const after = reorderedSlots(
      stored.map((row) => row.nid),
      orderedIds.flatMap((id) => nid.get(id) ?? []),
    )
    await renumber(tx, after)
    await markPending(tx, 'areas', area)
  },
  changes: (args) => args.orderedIds,
  describe: (args, db) => describeRow(db, 'areas', args.areaId, 'reorder'),
  places: (args) => [placeKey('areas', args.areaId), ...args.orderedIds.map((id) => placeKey('blocks', id))],
  refersTo: (args) => deviceRefs(args.areaId, ...args.orderedIds),
  reopen: async (args, db) =>
    (await onDevice(db, 'areas', args.areaId)) ? `/areas/${args.areaId}/blocks/order` : undefined,
}

/** A merge joins the device queue: the survivor takes the source's rows at once, the source leaves, marked until
 *  uploaded. */
export const blockMergeQueue: QueueEntry<z.input<typeof mergeBlocksSchema>> = {
  apply: (tx, args) => mergeBlocksOnDevice(tx, z.parse(mergeBlocksSchema, args)),
  ...mergeEntry('blocks'),
}
