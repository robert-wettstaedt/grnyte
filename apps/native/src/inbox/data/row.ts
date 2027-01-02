import { isKnownSourceType, isReportNotice, notificationView } from '@grnyte/shared/entities/feed/notification/caption'
import { fileParent } from '@grnyte/shared/entities/guidebook/file/parent'
import { ms } from '@grnyte/shared/powersync/rows'
import type { NotificationSourceType } from '@grnyte/shared/push/sourceType'
import {
  entityOf,
  fileFks,
  given,
  objectIn,
  type AboutRow,
  type EventContext,
  type Fk,
  type Person,
} from '../../feed/data/event'
import { personName } from '../../feed/data/person'
import { roleLabel } from '../../regions/role'
import type { InboxLead, InboxRowView } from '../row/words'

/** One notification of the inbox: the row's input, and the stored ids the page opens it with. */
export interface InboxItem {
  source: {
    /** The comment the notification was written about. */
    commentId: number | undefined
    decisionId: number | undefined
    eventId: number | undefined
    /** The video of a ready video, while it is there. */
    fileId: string | undefined
    regionId: number
    sourceType: NotificationSourceType
  }
  view: InboxRowView
}
/** One row of `INBOX_SQL`: the notification's columns with their stored names, and the rows it names nested in it. */
export interface StoredNotification extends AboutRow {
  actor: Person
  actor_fk: Fk
  created_at: string
  decision_fk: Fk
  event_fk: Fk
  metadata: null | string
  nid: number
  reaction_fk: Fk
  read_at: null | string
  region_fk: number
  source_type: string
}

/** A stored notification as the inbox's row reads it, or nothing for a kind this build does not know. `unread`: on
 *  arrival in this visit, not `read_at`. */
export function toInboxRow(row: StoredNotification, context: EventContext, unread: boolean): InboxItem | undefined {
  const sourceType = row.source_type
  if (!isKnownSourceType(sourceType)) return undefined
  const name = (id: Fk, person: Person | undefined) => personName(id, person?.username, context.membersSynced)
  const { key, params, ref } = notificationView(
    {
      actorName: name(row.actor_fk, row.actor),
      metadata: given(row.metadata),
      object: objectIn(row),
      sourceType,
    },
    (stored) => (stored == null ? undefined : roleLabel(stored)),
  )
  // A file borrows what it hangs on: with that gone there is nothing to show, as for any other thing that is gone.
  const orphan = row.subject_fk == null && row.file != null && !hangsOn(row.file)
  const entity = orphan ? undefined : entityOf(row, name)
  // A file has no page of its own: the row names what it hangs on.
  const aboutRef = ref?.type === 'file' ? row.file && fileParent(fileFks(row.file)) : ref
  return {
    source: {
      commentId: given(row.reaction_fk),
      decisionId: given(row.decision_fk),
      eventId: given(row.event_fk),
      fileId: sourceType === 'video_ready' ? row.file?.id : undefined,
      regionId: row.region_fk,
      sourceType,
    },
    view: {
      about:
        aboutRef == null || aboutRef.type === 'user' || aboutRef.type === 'file'
          ? undefined
          : { entity, ref: { id: String(aboutRef.id), type: aboutRef.type } },
      createdAt: ms(row.created_at) ?? 0,
      id: row.nid,
      lead: leadOf(row, sourceType, context.membersSynced),
      region: context.regions.size > 1 ? context.regions.get(row.region_fk) : undefined,
      sentence: { key, params },
      unread,
    },
  }
}

/** `null` when nobody can be named: they deleted their account, or left once every member has arrived. */
function leadName(row: StoredNotification, membersSynced: boolean): null | string | undefined {
  if (row.actor_fk != null && row.actor != null) return row.actor.username
  return row.actor_fk == null || membersSynced ? null : undefined
}

const hangsOn = (file: NonNullable<AboutRow['file']>) => (file.route ?? file.ascent ?? file.block ?? file.area) != null

/** What stands at the start: what happened for a notice nobody signed, the frame of a ready video, else who acted. */
function leadOf(row: StoredNotification, sourceType: NotificationSourceType, membersSynced: boolean): InboxLead {
  if (sourceType === 'community_favorite') return { icon: 'award', kind: 'symbol' }
  if (row.decision_fk != null) return { icon: 'trash', kind: 'symbol' }
  if (isReportNotice(sourceType)) return { icon: 'flag', kind: 'symbol' }
  const guid = row.file?.bunny_stream_fk
  if (sourceType === 'video_ready' && guid != null) return { guid, kind: 'video' }
  return { kind: 'person', name: leadName(row, membersSynced) }
}
