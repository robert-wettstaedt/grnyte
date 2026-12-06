import { ascentQueue } from '$lib/entities/ascent/queue'
import { markFeedSeenQueue, markReadQueue } from '$lib/entities/notification/queue'
import { deleteCommentQueue, postCommentQueue, reactionQueue, restoreCommentQueue } from '$lib/entities/reaction/queue'
import type { QueueEntry } from './queue'

/** The mutators a PowerSync build queues on the device instead of sending at once, by name. Each one must
 *  deduplicate on a key in its args: an intent may be sent after the server forgot its write id. */
export const queueable: Record<string, QueueEntry<never>> = {
  'ascents.create': ascentQueue as QueueEntry<never>,
  'notifications.markFeedSeen': markFeedSeenQueue as QueueEntry<never>,
  'notifications.markRead': markReadQueue as QueueEntry<never>,
  'reactions.deleteComment': deleteCommentQueue as QueueEntry<never>,
  'reactions.postComment': postCommentQueue as QueueEntry<never>,
  'reactions.restoreComment': restoreCommentQueue as QueueEntry<never>,
  'reactions.toggle': reactionQueue as QueueEntry<never>,
}

/** Read state, not the person's changes: the sign-out prompt never counts these, though the drain still sends them. */
export const READ_STATE = ['notifications.markFeedSeen', 'notifications.markRead']
