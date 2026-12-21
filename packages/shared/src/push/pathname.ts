import type { NotificationSourceType } from '#push/sourceType'

/**
 * Where a push opens. The service worker hands whatever is here to `clients.openWindow`, so it
 * must stay in step with the web's `/(app)/(shell)/events/[id]`.
 *
 * The inbox is the fallback for a row that names no card, but never for the queue-only pair, whose
 * row it cannot show. An invitee goes to settings, where `listMyInvitations` renders the accept;
 * a removed member has no destination inside the region at all, so they get the app.
 */
export function pathnameFor(row: {
  decisionFk?: null | number
  eventFk: null | number
  fileFk: null | string
  reactionFk: null | number
  regionFk?: number
  sourceType: NotificationSourceType
}): string {
  if (row.sourceType === 'content_reported' && row.regionFk != null) {
    return `/regions/${row.regionFk}/moderation`
  }

  if (row.sourceType === 'invitation_received') {
    return '/settings'
  }

  if (row.sourceType === 'membership_removed') {
    return '/'
  }

  if (row.decisionFk != null) {
    return `/notices/${row.decisionFk}`
  }

  // Only when the parent could not be resolved. `/f/<id>` renders any file, but it is a share
  // surface with no nav, so a reader who lands there from a push cannot get back into the app.
  if (row.fileFk != null) {
    return `/f/${row.fileFk}`
  }

  if (row.eventFk == null) {
    return '/notifications'
  }

  return `/events/${row.eventFk}${row.reactionFk == null ? '' : `?comment=${row.reactionFk}`}`
}
