import * as z from '$lib/components/forms/validation/zod'
import { mergeAreasOnDevice } from '$lib/entities/device/deviceMerges'
import { moveAreasOnDevice } from '$lib/entities/device/deviceMoves'
import type { QueueEntry } from '@grnyte/shared/queue/queue'
import { mergeEntry, moveEntry } from '@grnyte/shared/queue/subject'
import { mergeAreasSchema, moveAreasSchema } from '../model/dto'

/** An area move joins the device queue: the areas show under their new parent at once, marked until uploaded. */
export const areaMoveQueue: QueueEntry<z.input<typeof moveAreasSchema>> = {
  apply: (tx, args) => moveAreasOnDevice(tx, z.parse(moveAreasSchema, args)),
  ...moveEntry('areas', 'areaIds', 'parentId'),
}

/** A merge joins the device queue: the survivor takes the source's rows at once, the source leaves, marked until
 *  uploaded. */
export const areaMergeQueue: QueueEntry<z.input<typeof mergeAreasSchema>> = {
  apply: (tx, args) => mergeAreasOnDevice(tx, z.parse(mergeAreasSchema, args)),
  ...mergeEntry('areas'),
}
