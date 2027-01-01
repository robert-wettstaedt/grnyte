import * as z from '$lib/components/forms/validation/zod'
import { mergeRoutesOnDevice } from '$lib/entities/device/deviceMerges'
import { moveRoutesOnDevice } from '$lib/entities/device/deviceMoves'
import type { QueueEntry } from '@grnyte/shared/queue/queue'
import { mergeEntry, moveEntry } from '@grnyte/shared/queue/subject'
import { mergeRoutesSchema, moveRoutesSchema } from '../model/dto'

/** A route move joins the device queue: the routes show on their new block at once, marked until uploaded. */
export const routeMoveQueue: QueueEntry<z.input<typeof moveRoutesSchema>> = {
  apply: (tx, args) => moveRoutesOnDevice(tx, z.parse(moveRoutesSchema, args)),
  ...moveEntry('routes', 'routeIds', 'blockId'),
}

/** A merge joins the device queue: the survivor takes the source's rows at once, the source leaves, marked until
 *  uploaded. */
export const routeMergeQueue: QueueEntry<z.input<typeof mergeRoutesSchema>> = {
  apply: (tx, args) => mergeRoutesOnDevice(tx, z.parse(mergeRoutesSchema, args)),
  ...mergeEntry('routes'),
}
