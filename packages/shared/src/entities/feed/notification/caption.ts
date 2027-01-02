import type { EventEntityRef } from '#entities/feed/event/entity'
import type { EventObjectType } from '#entities/feed/event/object'
import type { MessageKey } from '#i18n/message/key'
import { sourceTraits, type NotificationSourceType } from '#push/sourceType'

/**
 * What one inbox row says, decided before any markup touches it.
 *
 * A message key and its params, never resolved copy, the same contract the feed's cards use: a
 * test can then assert that a deleted ascent picks `notifications_ascentDeleted` without
 * asserting on the English or German sentence that key happens to hold this week.
 */
export interface NotificationView {
  key: MessageKey
  params: { actor: string; count?: number; name?: string; region?: string; role?: string }
  /**
   * What the row renders underneath the caption, for the shared hydration to resolve.
   *
   * Absent whenever the row would only repeat its own sentence: the inbox's `row: false` types
   * (see `sourceType.ts`):
   * - a role change stores the member it is about, which is the recipient, so the row would be
   *   their own name linking to their own profile;
   * - an accepted invitation stores the person who accepted, who is the actor the caption already
   *   names and the avatar already shows;
   * - a deleted ascent can only hydrate into a tombstone, and "your ascent" is the one thing the
   *   caption has already said.
   *
   * The region carries the place in each, and `regionFk` already holds it.
   */
  ref: EventEntityRef | undefined
}

/** One key per source type the traits know. */
const KEYS: Record<NotificationSourceType, MessageKey> = {
  ascent_deleted: 'notifications_ascentDeleted',
  ascent_edited: 'notifications_ascentEdited',
  comment: 'notifications_comment',
  comment_reaction: 'notifications_commentReaction',
  comment_reply: 'notifications_commentReply',
  community_favorite: 'notifications_communityFavorite',
  content_removed: 'notifications_contentRemoved',
  content_reported: 'notifications_contentReported',
  content_restored: 'notifications_contentRestored',
  invitation_received: 'notifications_invitationReceived',
  invite_accepted: 'notifications_inviteAccepted',
  membership_removed: 'notifications_membershipRemoved',
  mention: 'notifications_mention',
  reaction: 'notifications_reaction',
  report_closed: 'notifications_reportActedOn',
  role_changed: 'notifications_roleChanged',
  video_ready: 'notifications_videoReady',
}

/**
 * Only what the sentence reads, so the push cron can hand over a database row without inventing
 * the fields the inbox needs and it does not (an id, a clock, a read stamp).
 */
export interface NotificationSubject {
  actorName: string
  /** Whatever the sentence needs that the entity cannot answer, e.g. the granted role. */
  metadata: string | undefined
  /** Which object, from whichever typed column is set. Absent when none is. */
  object: undefined | { id: number | string; type: EventObjectType }
  /** What the row is about, named. Only the push cron joins it: the inbox draws the entity row
   *  instead, and a sentence repeating the name beside that row says it twice. */
  objectName?: string
  /** The region's name, for the two sentences that say it. The cron joins it; the inbox never
   *  needs it, so it stays optional rather than becoming a field every caller has to fetch. */
  regionName?: string
  sourceType: NotificationSourceType
}

/** A build only has a sentence for the types it knows: a later server can store one it does not. */
export const isKnownSourceType = (value: string): value is NotificationSourceType => Object.hasOwn(KEYS, value)

/** `roleLabel`: a stored role in the app's words, or nothing for one it does not assign, which gets the plain sentence. */
export function notificationView(
  notification: NotificationSubject,
  roleLabel: (stored: string | undefined) => string | undefined,
): NotificationView {
  const role = notification.sourceType === 'role_changed' ? roleLabel(notification.metadata) : undefined

  // The inbox draws the entity row, so its sentence never needs the name; a push has no row and
  // says it in the title. Only the cron passes `objectName`, so only the push picks the key.
  const named = notification.sourceType === 'video_ready' && (notification.objectName ?? '').length > 0

  const items = REMOVAL.has(notification.sourceType) ? removedItems(notification.metadata) : []
  const report = isReportNotice(notification.sourceType) ? reportNotice(notification.metadata) : undefined

  return {
    key: named ? 'notifications_videoReadyNamed' : keyOf(notification.sourceType, items, report, role),
    params: {
      actor: notification.actorName,
      count: items.length,
      name: report?.name ?? (items.length === 1 ? items[0].name : notification.objectName),
      region: notification.regionName,
      role,
    },
    // A row whose object is gone has none to point at, which reads the same way as the
    // sentence-only types: the sentence stands on its own and nothing is drawn under
    // it. The sentence itself never asked what type the object was.
    ref:
      !sourceTraits(notification.sourceType).row || notification.object == null
        ? undefined
        : { id: String(notification.object.id), type: notification.object.type },
  }
}

/** The sentence of a type, which for some depends on what the stored details say. */
function keyOf(
  sourceType: NotificationSourceType,
  items: ReturnType<typeof removedItems>,
  report: ReturnType<typeof reportNotice> | undefined,
  role: string | undefined,
): NotificationView['key'] {
  if (REMOVAL.has(sourceType)) return removalKey(sourceType, items)
  if (report != null) return reportKey(sourceType, report)
  if (role == null && sourceType === 'role_changed') return 'notifications_roleChangedPlain'
  return KEYS[sourceType]
}

const REMOVAL = new Set<NotificationSourceType>(['content_removed', 'content_restored'])
const REPORT = new Set<NotificationSourceType>(['content_reported', 'report_closed'])

export const isReportNotice = (sourceType: NotificationSourceType): boolean => REPORT.has(sourceType)

// A leaf goes by what holds it, so its sentence names the kind; a reversed photo was not restored.
const REMOVED_ONE: Partial<Record<string, MessageKey>> = {
  ascent: 'notifications_contentRemovedAscent',
  file: 'notifications_contentRemovedFile',
  topo: 'notifications_contentRemovedTopo',
}
const RESTORED_ONE: Partial<Record<string, MessageKey>> = {
  ascent: 'notifications_contentRestoredAscent',
  file: 'notifications_contentReversedFile',
  topo: 'notifications_contentReversedTopo',
}

/** What a removal's `metadata` lists, and a report notice's holds, as far as the sentence reads them. */
interface RemovedItem {
  kind: string
  name: string
}
interface ReportNotice {
  kind: string
  name?: string
  outcome?: string
}
type ReportSentence = 'actedOn' | 'reported' | 'stays'

function parseMetadata(metadata: null | string | undefined): unknown {
  try {
    return JSON.parse(metadata ?? 'null')
  } catch {
    return undefined
  }
}

function removalKey(sourceType: NotificationSourceType, items: RemovedItem[]): MessageKey {
  const removed = sourceType === 'content_removed'
  if (items.length > 1) return removed ? 'notifications_contentRemovedMany' : 'notifications_contentRestoredMany'
  const kind = items[0]?.kind
  return (kind && (removed ? REMOVED_ONE : RESTORED_ONE)[kind]) || KEYS[sourceType]
}

function removedItems(metadata: null | string | undefined): RemovedItem[] {
  const parsed = parseMetadata(metadata)
  return Array.isArray(parsed) ? (parsed as RemovedItem[]) : []
}

// Comments go unnamed; a leaf goes by what holds it, so its sentence names the kind.
const REPORT_KEYS: Record<ReportSentence, Partial<Record<string, MessageKey>> & { named: MessageKey }> = {
  actedOn: {
    ascent: 'notifications_reportActedOnAscent',
    comment: 'notifications_reportActedOnComment',
    file: 'notifications_reportActedOnFile',
    named: 'notifications_reportActedOn',
    topo: 'notifications_reportActedOnTopo',
  },
  reported: {
    ascent: 'notifications_contentReportedAscent',
    comment: 'notifications_contentReportedComment',
    file: 'notifications_contentReportedFile',
    named: 'notifications_contentReported',
    topo: 'notifications_contentReportedTopo',
  },
  stays: {
    ascent: 'notifications_reportStaysAscent',
    comment: 'notifications_reportStaysComment',
    file: 'notifications_reportStaysFile',
    named: 'notifications_reportStays',
    topo: 'notifications_reportStaysTopo',
  },
}

function reportKey(sourceType: NotificationSourceType, { kind, outcome }: ReportNotice): MessageKey {
  const keys = REPORT_KEYS[sourceType === 'content_reported' ? 'reported' : outcome === 'stays' ? 'stays' : 'actedOn']
  return keys[kind] ?? keys.named
}

function reportNotice(metadata: null | string | undefined): ReportNotice {
  const parsed = parseMetadata(metadata)
  return parsed != null && typeof parsed === 'object' ? (parsed as ReportNotice) : { kind: 'comment' }
}
