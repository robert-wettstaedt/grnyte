import { topoDeleteQueue, topoLinesQueue, topoReorderQueue } from '$lib/entities/guidebook/topo/write/queue'
import type { QueueEntry } from '@grnyte/shared/queue/queue'
import { sharedQueueable } from '@grnyte/shared/queue/queueable'

/** Every mutator the web app queues: the shared list and the topo writes, which have not moved there yet. Each
 *  deduplicates on a key in its args, as there. */
export const queueable: Record<string, QueueEntry<never>> = {
  ...sharedQueueable,
  'topos.delete': topoDeleteQueue as QueueEntry<never>,
  'topos.reorder': topoReorderQueue as QueueEntry<never>,
  'topos.saveLines': topoLinesQueue as QueueEntry<never>,
}
