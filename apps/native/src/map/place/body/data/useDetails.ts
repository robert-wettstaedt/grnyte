import { useStatus } from '@powersync/react'
import { useState } from 'react'
import { m } from '../../../../paraglide/messages'
import { useRead } from '../../../../sync/read/useRead'
import { decided } from './decided'
import { detailsOf, detailsQuery, type Details, type DetailsRow } from './details'

/** A place from the device's database, live. `undefined` while it loads, `null` once it is known to be gone. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its query has tests
export function useDetails(key: string): Details | null | undefined {
  const { parameters, sql } = detailsQuery(key)
  // Before the first sync a place that is missing may still come.
  const synced = useStatus().forStream({ name: 'map', parameters: null })?.subscription.hasSynced === true
  const read = useRead<DetailsRow>(sql, parameters, synced)
  const [last, setLast] = useState<{ key: string; value: DetailsRow }>()
  if (read.answered && read.data[0] != null && read.data[0] !== last?.value) setLast({ key, value: read.data[0] })
  const row = decided(key, { ...read, synced }, read.data[0], last)
  return (
    row &&
    detailsOf(key, row, {
      block: m.common_block(),
      parking: m.events_fieldParkingLocation(),
      unnamed: m.common_unnamed(),
    })
  )
}
