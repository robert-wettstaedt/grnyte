import type * as z from '$lib/components/forms/validation/zod'
import type { Deletion } from '$lib/entities/moderation/moderation/model/dto'
import { entityHref } from '$lib/entities/ref/href'
import { whileDeleting } from '$lib/sync/resource/deleting.svelte'
import { write } from '$lib/sync/write/write'
import { undoOfQueued } from '$lib/sync/write/writeResult'
import { mutators } from '$lib/sync/zero/mutators'
import type { updateBlockSchema } from '@grnyte/shared/entities/guidebook/block/schema'
import type {
  BlockFormInput,
  DeleteBlockSnapshot,
  mergeBlocksSchema,
  moveBlocksSchema,
  restoreBlockSchema,
  setBlockGeolocationSchema,
} from '../model/dto'

type Pin = { id: number; lat: number; long: number }

/** Queued by both rows' uuids; lands on the survivor's page, `survivor` its page id. */
export const mergeBlocks = (values: z.input<typeof mergeBlocksSchema>, survivor: number) =>
  write(mutators.blocks.merge(values), { redirectTo: entityHref('blocks', survivor) })

/** Answers each source area's slot order from before, which its Undo passes back as `restoreOrder`. */
export const moveBlocks = (values: z.input<typeof moveBlocksSchema>) =>
  write<{ previous: { areaId: number | string; order: (number | string)[] }[] }>(mutators.blocks.move(values))

/** Queued under its device id, so it lands on the new block's page offline too. */
export const createBlock = (values: BlockFormInput & { uuid: string }) =>
  write<{ id: number }>(mutators.blocks.create(values), { redirectTo: entityHref('blocks', values.uuid) })

export const updateBlock = (values: BlockFormInput, was: NonNullable<z.input<typeof updateBlockSchema>['was']>) =>
  write(mutators.blocks.update({ ...values, was }), { redirectTo: entityHref('blocks', values.id!) })

export const setBlockGeolocation = (pin: z.input<typeof setBlockGeolocationSchema>) =>
  write(mutators.blocks.setGeolocation(pin), { redirectTo: entityHref('blocks', pin.id) })

/** A rough pin from a topo photo; a no-op once the block has one. Stays on the screen. */
export const estimateBlockGeolocation = (pin: Pin) => write(mutators.blocks.estimateGeolocation(pin))

/** Names the area and its blocks by uuid, so a reorder queued offline reaches rows made offline too. */
export const reorderBlocks = (area: { id: number; uuid: string }, orderedIds: string[], was: string) =>
  write(mutators.blocks.reorder({ areaId: area.uuid, orderedIds, was }), { redirectTo: entityHref('areas', area.id) })

/** Leaves for the block's area. Queued by its uuid, unless a moderator removes it. */
export const deleteBlock = (...[block, removal]: Deletion<{ areaFk: number; id: number }>) =>
  whileDeleting('blocks', block.id, async () => {
    const id = 'uuid' in block ? block.uuid : block.id
    const result = await write<DeleteBlockSnapshot>(mutators.blocks.delete({ id, removal }), {
      direct: removal != null,
      redirectTo: entityHref('areas', block.areaFk),
    })
    return undoOfQueued(result, { blockId: id, mode: 'soft' })
  })

export const restoreBlock = (snapshot: z.input<typeof restoreBlockSchema>) =>
  write(mutators.blocks.restore(snapshot), { redirectTo: () => entityHref('blocks', snapshot.blockId) })
