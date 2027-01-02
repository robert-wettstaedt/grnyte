import { markFeedSeenQueue, markReadQueue } from '#entities/feed/notification/queue'
import { deleteCommentQueue, postCommentQueue, reactionQueue, restoreCommentQueue } from '#entities/feed/reaction/queue'
import {
  areaCreateQueue,
  areaDeleteQueue,
  areaMergeQueue,
  areaMoveQueue,
  areaQueue,
  areaRestoreQueue,
} from '#entities/guidebook/area/queue'
import {
  blockCreateQueue,
  blockDeleteQueue,
  blockGeolocationQueue,
  blockMergeQueue,
  blockMoveQueue,
  blockQueue,
  blockReorderQueue,
  blockRestoreQueue,
} from '#entities/guidebook/block/queue'
import {
  routeCreateQueue,
  routeDeleteQueue,
  routeMergeQueue,
  routeMoveQueue,
  routeQueue,
  routeRestoreQueue,
} from '#entities/guidebook/route/queue'
import { topoDeleteQueue, topoLinesQueue, topoReorderQueue } from '#entities/guidebook/topo/queue'
import { ascentDeleteQueue, ascentEditQueue, ascentQueue } from '#entities/logbook/ascent/queue'
import { favoriteQueue } from '#entities/logbook/favorite/queue'
import { settingsQueue } from '#entities/membership/user/queue'
import type { QueueEntry } from '#queue/queue'

/** The mutators both apps queue on the device instead of sending at once, by name. Each one must deduplicate on a key in
 *  its args (an edit: its `was` and new values): an intent may be sent after the server forgot its write id. */
export const sharedQueueable: Record<string, QueueEntry<never>> = {
  'areas.create': areaCreateQueue as QueueEntry<never>,
  'areas.delete': areaDeleteQueue as QueueEntry<never>,
  'areas.merge': areaMergeQueue as QueueEntry<never>,
  'areas.move': areaMoveQueue as QueueEntry<never>,
  'areas.restore': areaRestoreQueue as QueueEntry<never>,
  'areas.update': areaQueue as QueueEntry<never>,
  'ascents.create': ascentQueue as QueueEntry<never>,
  'ascents.delete': ascentDeleteQueue as QueueEntry<never>,
  'ascents.update': ascentEditQueue as QueueEntry<never>,
  'blocks.create': blockCreateQueue as QueueEntry<never>,
  'blocks.delete': blockDeleteQueue as QueueEntry<never>,
  'blocks.merge': blockMergeQueue as QueueEntry<never>,
  'blocks.move': blockMoveQueue as QueueEntry<never>,
  'blocks.reorder': blockReorderQueue as QueueEntry<never>,
  'blocks.restore': blockRestoreQueue as QueueEntry<never>,
  'blocks.setGeolocation': blockGeolocationQueue as QueueEntry<never>,
  'blocks.update': blockQueue as QueueEntry<never>,
  'favorites.set': favoriteQueue as QueueEntry<never>,
  'notifications.markFeedSeen': markFeedSeenQueue as QueueEntry<never>,
  'notifications.markRead': markReadQueue as QueueEntry<never>,
  'reactions.deleteComment': deleteCommentQueue as QueueEntry<never>,
  'reactions.postComment': postCommentQueue as QueueEntry<never>,
  'reactions.restoreComment': restoreCommentQueue as QueueEntry<never>,
  'reactions.toggle': reactionQueue as QueueEntry<never>,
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

/** What the native app queues: a settings choice too, which the web app still sends at once. */
export const nativeQueueable: Record<string, QueueEntry<never>> = {
  ...sharedQueueable,
  'users.updateSettings': settingsQueue as QueueEntry<never>,
}

/** Read state, not the person's changes: the sign-out prompt never counts these, though the drain still sends them. */
export const READ_STATE = ['notifications.markFeedSeen', 'notifications.markRead']
