import { markFeedSeenQueue } from '@grnyte/shared/entities/feed/notification/queue'
import { reactionQueue } from '@grnyte/shared/entities/feed/reaction/queue'
import { ms } from '@grnyte/shared/powersync/rows'
import { enqueue } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'

/** Saves up to when the feed was seen. Only a newer time is queued, or each visit offline would add one. */
export async function markFeedSeen(db: AbstractPowerSyncDatabase, account: string, seenAt: number): Promise<void> {
  const settings = await db.getOptional<{ seen_up_to_event_at: null | string }>(
    'select seen_up_to_event_at from user_settings where auth_user_fk = ?',
    [account],
  )
  if ((ms(settings?.seen_up_to_event_at) ?? 0) >= seenAt) return
  await enqueue(db, 'notifications.markFeedSeen', markFeedSeenQueue, { seenAt }, account)
}

/** Holds `emoji` on an event, or none, offline too, and none on the events in `alsoOn`. It names the state wanted, so a
 *  resend never flips it back. */
export async function saveReaction(
  db: AbstractPowerSyncDatabase,
  account: string,
  eventId: number,
  emoji: string | undefined,
  alsoOn: readonly number[] = [],
): Promise<void> {
  // The new one first: if queueing stops halfway, there is one too many, never one too few.
  if (emoji == null) await takeBack(db, account, eventId)
  else await enqueue(db, 'reactions.toggle', reactionQueue, { emoji, eventId, on: true }, account)
  for (const id of alsoOn) await takeBack(db, account, id)
}

async function takeBack(db: AbstractPowerSyncDatabase, account: string, eventId: number): Promise<void> {
  const held = await db.getOptional<{ body: string }>(
    `select r.body from reactions r join users u on u.nid = r.user_fk
      where u.auth_user_fk = ? and r.event_fk = ? and r.type = 'emoji' and r.parent_fk is null and r.deleted_at is null`,
    [account, eventId],
  )
  if (held == null) return
  await enqueue(db, 'reactions.toggle', reactionQueue, { emoji: held.body, eventId, on: false }, account)
}
