import en from '@grnyte/shared/messages/en'
import { AREA_MAP_SQL, MAP_SQL } from '@grnyte/shared/powersync/sql'
import { useQuery } from '@powersync/react'
import { placesOf, type AreaRow, type BlockRow, type Place } from './places'

const COPY = { block: en.common_block, parking: en.areas_parkingLocations }

/** Everything the map draws in the reader's regions, live. Empty until both reads have answered: blocks drawn before
 *  their areas would show every outer area, then regroup. */
export function usePlaces(): Place[] {
  const blocks = useQuery<BlockRow>(MAP_SQL, [], { rowComparator: BLOCKS })
  const areas = useQuery<AreaRow>(AREA_MAP_SQL, [], { rowComparator: AREAS })
  if (blocks.isLoading || areas.isLoading || areas.data.length === 0) return NONE
  return placesOf(blocks.data, areas.data, COPY)
}

const NONE: Place[] = []

// Only what the map reads: a write to another column hands back the same rows, so nothing is laid out again.
const read = <Row extends { nid: number }>(...columns: (keyof Row)[]) => ({
  compareBy: (row: Row) => JSON.stringify(columns.map((column) => row[column])),
  keyBy: (row: Row) => String(row.nid),
})
const AREAS = read<AreaRow>('name', 'nid', 'parent_fk', 'parking', 'type')
const BLOCKS = read<BlockRow>('area', 'area_fk', 'geolocation', 'grade_counts', 'name', 'nid', 'order', 'region_fk')
