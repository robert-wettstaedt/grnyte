import { UNREAD_CAP } from '@grnyte/shared/entities/feed/notification/unread'
import { UNREAD_SQL } from '@grnyte/shared/powersync/sql'
import { useRead } from '../../sync/read/useRead'
import { useSynced } from '../../sync/read/useSynced'

/** How many notifications are unread, at most one past `UNREAD_CAP`, which its reader caps. `undefined` until the
 *  inbox has arrived on this device: the count is unknown then, not zero. */
export function useUnread(): number | undefined {
  const arrived = useSynced('inbox')
  const read = useRead<{ nid: number }>(UNREAD_SQL, [UNREAD_CAP + 1], arrived)
  return arrived && read.answered ? read.data.length : undefined
}
