import { areaMergeQueue, areaMoveQueue } from '$lib/entities/guidebook/area/write/queue'
import {
  blockGeolocationQueue,
  blockMergeQueue,
  blockMoveQueue,
  blockReorderQueue,
} from '$lib/entities/guidebook/block/write/queue'
import { routeMergeQueue, routeMoveQueue } from '$lib/entities/guidebook/route/write/queue'
import { topoDeleteQueue, topoLinesQueue, topoReorderQueue } from '$lib/entities/guidebook/topo/write/queue'
import type { QueueEntry } from '@grnyte/shared/queue/queue'
import { sharedQueueable } from '@grnyte/shared/queue/queueable'

/** Every mutator the web app queues: the shared list, and the moves, merges, reorders, the pin and the topo writes,
 *  which have not moved there yet. Each deduplicates on a key in its args, as there. */
export const queueable: Record<string, QueueEntry<never>> = {
  ...sharedQueueable,
  'areas.merge': areaMergeQueue as QueueEntry<never>,
  'areas.move': areaMoveQueue as QueueEntry<never>,
  'blocks.merge': blockMergeQueue as QueueEntry<never>,
  'blocks.move': blockMoveQueue as QueueEntry<never>,
  'blocks.reorder': blockReorderQueue as QueueEntry<never>,
  'blocks.setGeolocation': blockGeolocationQueue as QueueEntry<never>,
  'routes.merge': routeMergeQueue as QueueEntry<never>,
  'routes.move': routeMoveQueue as QueueEntry<never>,
  'topos.delete': topoDeleteQueue as QueueEntry<never>,
  'topos.reorder': topoReorderQueue as QueueEntry<never>,
  'topos.saveLines': topoLinesQueue as QueueEntry<never>,
}
