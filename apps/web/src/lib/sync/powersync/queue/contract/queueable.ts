import {
  areaCreateQueue,
  areaDeleteQueue,
  areaMergeQueue,
  areaMoveQueue,
  areaQueue,
  areaRestoreQueue,
} from '$lib/entities/guidebook/area/write/queue'
import {
  blockCreateQueue,
  blockDeleteQueue,
  blockGeolocationQueue,
  blockMergeQueue,
  blockMoveQueue,
  blockQueue,
  blockReorderQueue,
  blockRestoreQueue,
} from '$lib/entities/guidebook/block/write/queue'
import {
  routeCreateQueue,
  routeDeleteQueue,
  routeMergeQueue,
  routeMoveQueue,
  routeQueue,
  routeRestoreQueue,
} from '$lib/entities/guidebook/route/write/queue'
import { topoDeleteQueue, topoLinesQueue, topoReorderQueue } from '$lib/entities/guidebook/topo/write/queue'
import type { QueueEntry } from '@grnyte/shared/queue/queue'
import { sharedQueueable } from '@grnyte/shared/queue/queueable'

/** Every mutator the web app queues: the library's, and the guidebook ones, which no native screen writes yet. Each
 *  deduplicates on a key in its args, as there. */
export const queueable: Record<string, QueueEntry<never>> = {
  ...sharedQueueable,
  'areas.create': areaCreateQueue as QueueEntry<never>,
  'areas.delete': areaDeleteQueue as QueueEntry<never>,
  'areas.merge': areaMergeQueue as QueueEntry<never>,
  'areas.move': areaMoveQueue as QueueEntry<never>,
  'areas.restore': areaRestoreQueue as QueueEntry<never>,
  'areas.update': areaQueue as QueueEntry<never>,
  'blocks.create': blockCreateQueue as QueueEntry<never>,
  'blocks.delete': blockDeleteQueue as QueueEntry<never>,
  'blocks.merge': blockMergeQueue as QueueEntry<never>,
  'blocks.move': blockMoveQueue as QueueEntry<never>,
  'blocks.reorder': blockReorderQueue as QueueEntry<never>,
  'blocks.restore': blockRestoreQueue as QueueEntry<never>,
  'blocks.setGeolocation': blockGeolocationQueue as QueueEntry<never>,
  'blocks.update': blockQueue as QueueEntry<never>,
  'routes.create': routeCreateQueue as QueueEntry<never>,
  'routes.delete': routeDeleteQueue as QueueEntry<never>,
  'routes.merge': routeMergeQueue as QueueEntry<never>,
  'routes.move': routeMoveQueue as QueueEntry<never>,
  'routes.restore': routeRestoreQueue as QueueEntry<never>,
  'routes.update': routeQueue as QueueEntry<never>,
  'topos.delete': topoDeleteQueue as QueueEntry<never>,
  'topos.reorder': topoReorderQueue as QueueEntry<never>,
  'topos.saveLines': topoLinesQueue as QueueEntry<never>,
}
