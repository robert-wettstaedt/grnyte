import { useState } from 'react'
import { m } from '../../../../paraglide/messages'
import { useRead } from '../../../../sync/read/useRead'
import { useSynced } from '../../../../sync/read/useSynced'
import type { Visit } from '../../history/history'
import { decided } from './decided'
import { detailsOf, detailsQuery, type Details, type DetailsRow } from './details'

/** A place from the device's database, live. `undefined` while it loads, `null` once it is known to be gone. `visit`: its
 *  details stay while its key changes, as that of a place made on this device does with its upload. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its query has tests
export function useDetails(key: string, visit: Pick<Visit, 'gone' | 'id' | 'uuid'>): Details | null | undefined {
  const { parameters, sql } = detailsQuery(key)
  // Before the first sync a place that is missing may still come.
  const synced = useSynced('map')
  const read = useRead<DetailsRow>(sql, parameters, synced)
  const page = String(visit.id)
  const [last, setLast] = useState<{ key: string; value: DetailsRow }>()
  if (read.answered && read.data[0] != null && read.data[0] !== last?.value) setLast({ key: page, value: read.data[0] })
  const row = decided(page, { ...read, held: visit.uuid != null && !visit.gone, synced }, read.data[0], last)
  return (
    row &&
    detailsOf(key, row, {
      block: m.common_block(),
      parking: m.events_fieldParkingLocation(),
      unnamed: m.common_unnamed(),
    })
  )
}
