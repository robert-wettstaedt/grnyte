import { areaCreateQueue, areaQueue } from '$lib/entities/area/queue'
import { ascentEditQueue, ascentQueue } from '$lib/entities/ascent/queue'
import { blockCreateQueue, blockLocationQueue, blockQueue } from '$lib/entities/block/queue'
import { markFeedSeenQueue, markReadQueue } from '$lib/entities/notification/queue'
import { deleteCommentQueue, postCommentQueue, reactionQueue, restoreCommentQueue } from '$lib/entities/reaction/queue'
import { routeCreateQueue, routeQueue } from '$lib/entities/route/queue'
import { topoLinesQueue } from '$lib/entities/topo/queue'
import type { QueueEntry } from './queue'

/** The mutators queued on the device instead of sending at once, by name. Each one must deduplicate on a key in
 *  its args (an edit: its `was` and new values): an intent may be sent after the server forgot its write id. */
export const queueable: Record<string, QueueEntry<never>> = {
  'areas.create': areaCreateQueue as QueueEntry<never>,
  'areas.update': areaQueue as QueueEntry<never>,
  'ascents.create': ascentQueue as QueueEntry<never>,
  'ascents.update': ascentEditQueue as QueueEntry<never>,
  'blocks.create': blockCreateQueue as QueueEntry<never>,
  'blocks.setLocation': blockLocationQueue as QueueEntry<never>,
  'blocks.update': blockQueue as QueueEntry<never>,
  'notifications.markFeedSeen': markFeedSeenQueue as QueueEntry<never>,
  'notifications.markRead': markReadQueue as QueueEntry<never>,
  'reactions.deleteComment': deleteCommentQueue as QueueEntry<never>,
  'reactions.postComment': postCommentQueue as QueueEntry<never>,
  'reactions.restoreComment': restoreCommentQueue as QueueEntry<never>,
  'reactions.toggle': reactionQueue as QueueEntry<never>,
  'routes.create': routeCreateQueue as QueueEntry<never>,
  'routes.update': routeQueue as QueueEntry<never>,
  'topos.saveLines': topoLinesQueue as QueueEntry<never>,
}

/** Read state, not the person's changes: the sign-out prompt never counts these, though the drain still sends them. */
export const READ_STATE = ['notifications.markFeedSeen', 'notifications.markRead']
