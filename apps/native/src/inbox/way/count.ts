import { UNREAD_CAP } from '@grnyte/shared/entities/feed/notification/unread'
import { m } from '../../paraglide/messages'

/** The number in the badge on the way to the inbox, or none. */
export const countLabel = (unread = 0) =>
  unread === 0 ? undefined : unread > UNREAD_CAP ? `${UNREAD_CAP}+` : String(unread)

/** A way to the inbox as a screen reader says it. */
export function withUnread(name: string, unread: number | undefined) {
  const count = countLabel(unread)
  return count == null ? name : `${name}, ${m.notifications_unread({ count })}`
}
