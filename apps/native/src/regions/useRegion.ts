import { useStatus } from '@powersync/react'
import { getLocale } from '../paraglide/runtime'
import { isOffline } from '../sync/read/offline'
import { useRead } from '../sync/read/useRead'
import { useSynced } from '../sync/read/useSynced'
import { MEMBERS_SQL, REGION_SQL, regionPage, type MemberRow, type RegionRecord } from './region'

/** One region and its members, live from the device, and why either is not there. */
export function useRegion(id: number) {
  const offline = isOffline(useStatus())
  const essentials = useSynced('essentials')
  // The other members and their names come with these two, after the region's own.
  const activity = useSynced('region_activity')
  const names = useSynced('members')
  const synced = activity && names
  const read = useRead<RegionRecord>(REGION_SQL, [id], essentials)
  // A read of their own: it is made again when their streams arrive.
  const rows = useRead<MemberRow>(MEMBERS_SQL, [id], synced)
  return regionPage({
    locale: getLocale(),
    members: rows,
    membersSynced: synced,
    offline,
    onRetry: () => {
      read.retry()
      rows.retry()
    },
    read,
    region: read.data.at(0),
    rows: rows.data,
    synced: essentials,
  })
}
