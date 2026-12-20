import type { RegionMembership } from '$lib/entities/membership/region/model/dto'
import { usersSettled } from '$lib/sync/powersync/db/db.svelte'
import { sqlResource } from '$lib/sync/powersync/live/resource.svelte'
import type { QueryResource } from '$lib/sync/resource/resource.svelte'
import { cardRow, NOTIFICATION_ROW } from '@grnyte/shared/powersync/cardTree'
import { INBOX_SQL, UNREAD_SQL } from '@grnyte/shared/powersync/sql'
import type { NotificationListItem } from './dto'
import { toNotification, type NotificationRow } from './mapper'

/** As the Zero module's: the bell says "99+" past it. */
export const UNREAD_CAP = 99

// A row draws its entity from guidebook, activity, media and member rows.
const STREAMS = ['inbox', 'guidebook', 'region_activity', 'media', 'members']

/** The inbox, from the device: the newest 50 the `inbox` stream holds. `userRegions` feeds each row's region crumb. */
export function notificationList(userRegions: () => RegionMembership[]): QueryResource<NotificationListItem[]> {
  const rows = sqlResource(
    () => INBOX_SQL,
    () => [],
    (rows: { row: string }[]) => rows.map((row) => cardRow(NOTIFICATION_ROW, JSON.parse(row.row)) as NotificationRow),
    () => STREAMS,
  )
  // Mapped outside the read, so a row re-maps once the members stream settles (priority 2, after `inbox`).
  const items = $derived(rows.data.map((row) => toNotification(row, userRegions(), usersSettled())))
  return {
    get data() {
      return items
    },
    get phase() {
      return rows.phase
    },
  }
}

/** The unread count, capped, from the device. Unanswered (no count) until the `inbox` stream confirms. */
export function unreadNotificationList() {
  return sqlResource(
    () => UNREAD_SQL,
    () => [UNREAD_CAP + 1],
    (rows: { nid: number }[]) => rows.map((row) => ({ id: row.nid })),
    () => 'inbox',
  )
}
