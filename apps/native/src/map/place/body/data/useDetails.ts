import { useQuery, useStatus } from '@powersync/react'
import { m } from '../../../../paraglide/messages'
import { detailsOf, detailsQuery, type Details, type DetailsRow } from './details'

/** A place from the device's database, live. `undefined` while it loads, `null` once it is known to be gone. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its query has tests
export function useDetails(key: string): Details | null | undefined {
  const { parameters, sql } = detailsQuery(key)
  const { data, fetchReason, isLoading } = useQuery<DetailsRow>(sql, parameters)
  // Before the first sync a place that is missing may still come.
  const synced = useStatus().forStream({ name: 'map', parameters: null })?.subscription.hasSynced === true
  // Android's page stays for the next place: until that one is read, `data` is still the last one's.
  if (fetchReason === 'settings-changed') return undefined
  return (
    detailsOf(key, data[0], {
      block: m.common_block(),
      parking: m.events_fieldParkingLocation(),
      unnamed: m.common_unnamed(),
    }) ?? (isLoading || !synced ? undefined : null)
  )
}
