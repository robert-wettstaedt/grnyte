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

/**
 * Holds `emoji` on an event, or none, offline too, and none on the events in `alsoOn`. It names the state wanted, so a
 * resend never flips it back. `shown`: the reader's emoji on an event as the feed shows it, for one the device does not
 * hold. Answers the ids of the writes it queued.
 */
export async function saveReaction(
  db: AbstractPowerSyncDatabase,
  account: string,
  eventId: number,
  emoji: string | undefined,
  alsoOn: readonly number[] = [],
  shown: (eventId: number) => string | undefined = () => undefined,
): Promise<string[]> {
  const takeBack = async (id: number) => {
    const held = await db.getOptional<{ body: string }>(
      `select r.body from reactions r join users u on u.nid = r.user_fk
        where u.auth_user_fk = ? and r.event_fk = ? and r.type = 'emoji' and r.parent_fk is null and r.deleted_at is null`,
      [account, id],
    )
    // The server takes back only the emoji it is told.
    const body = held?.body ?? shown(id)
    return body == null ? [] : [await toggle({ emoji: body, eventId: id, on: false })]
  }
  const toggle = (args: { emoji: string; eventId: number; on: boolean }) =>
    enqueue(db, 'reactions.toggle', reactionQueue, args, account)

  // The new one first: if queueing stops halfway, there is one too many, never one too few.
  const ids = emoji == null ? await takeBack(eventId) : [await toggle({ emoji, eventId, on: true })]
  for (const id of alsoOn) ids.push(...(await takeBack(id)))
  return ids
}
