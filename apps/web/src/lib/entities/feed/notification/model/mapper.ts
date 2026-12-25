import type { EventEntity } from '$lib/entities/feed/event/model/entity'
import { toEventEntity } from '$lib/entities/feed/event/model/mapper'
import type { RegionMembership } from '$lib/entities/membership/region/model/dto'
import { toActor } from '$lib/entities/ref/displayName'
import { queries } from '$lib/sync/zero/query/queries'
import type { QueryRow } from '$lib/sync/zero/types'
import { objectOf } from '@grnyte/shared/entities/feed/event/object'
import type { NotificationListItem } from './dto'

export type NotificationRow = QueryRow<typeof queries.listNotifications>

export function toNotification(
  row: NotificationRow,
  userRegions: RegionMembership[],
  settled = false,
): NotificationListItem {
  return {
    actor: toActor(row.actorFk, row.actor?.username, settled),
    actorFk: row.actorFk,
    // `created_at` carries a DB default, which Zero types as nullable; it never is.
    createdAt: row.createdAt ?? 0,
    decisionFk: row.decisionFk ?? undefined,
    // The row the inbox draws, built by the function the feed's cards are built with, off the same
    // six relations. A row whose object was already gone when the columns were backfilled carries
    // none, which reads as no row rather than as a tombstone: there is nothing left to name.
    entity: entityOf(row, userRegions),
    eventFk: row.eventFk ?? undefined,
    id: row.id,
    metadata: row.metadata ?? undefined,
    // What the row is ABOUT, as the ref the caption hands to the entity row. Derived from whichever
    // of the columns is set rather than stored twice.
    object: objectOf(row),
    reactionFk: row.reactionFk ?? undefined,
    readAt: row.readAt ?? undefined,
    regionFk: row.regionFk,
    sourceType: row.sourceType,
  }
}

/** All six. A `video_ready` row names a file, which has no page and no name of its own, so
 *  `toEventEntity` answers with the parent it landed on and the media hung off it. */
function entityOf(row: NotificationRow, userRegions: RegionMembership[]): EventEntity | undefined {
  return toEventEntity(
    {
      area: row.area,
      // An inbox row draws no media, so the ascent's files are neither synced nor read: a
      // notification is one line saying something happened, and the ascent's own screen is a tap
      // away. Spliced in empty because the shared builder reads the same shape a card does.
      ascent: row.ascent == null ? undefined : { ...row.ascent, files: [] },
      block: row.block,
      file: row.file,
      metadata: row.metadata,
      route: row.route,
      subject: row.subject,
    },
    userRegions,
  )
}
