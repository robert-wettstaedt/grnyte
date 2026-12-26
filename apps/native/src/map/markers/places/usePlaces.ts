import { AREA_MAP_SQL, MAP_SQL } from '@grnyte/shared/powersync/sql'
import { usePowerSync, useQuery, useStatus } from '@powersync/react'
import { useEffect, useMemo, useState } from 'react'
import { m } from '../../../paraglide/messages'
import type { Matches } from '../../explore/match/useMatches'
import { entityOf } from '../../explore/open/open'
import { comparing } from '../../rows'
import { locate, narrow, placesOf, type AreaRow, type BlockRow, type Located, type Place } from './places'

const NONE: Located[] = []

/** Everything the map draws in the reader's regions, live, narrowed by `matches` around the place whose key is `open`. Nothing until
 *  both reads have answered: blocks drawn before their areas would show every outer area, then regroup. */
// fallow-ignore-next-line complexity -- CRAP only: a hook over live reads, its rules are tested beside it
export function usePlaces(
  matches: Matches | undefined,
  open: string | undefined,
): undefined | { areas: readonly AreaRow[]; places: Place[] } {
  const blocks = useQuery<BlockRow>(MAP_SQL, [], { rowComparator: BLOCKS })
  const areas = useQuery<AreaRow>(AREA_MAP_SQL, [], { rowComparator: AREAS })
  // By hand: the compiler holds no value built from an object made here, and a large region takes long to lay out.
  const located = useMemo(() => locate(blocks.data, areas.data, m.common_block()), [areas.data, blocks.data])
  const [last, setLast] = useState(NONE)
  // The same array while the same blocks are left: a tap lays nothing out again.
  const kept = matches == null ? NONE : narrow(located, areas.data, { ...matches, open: entityOf(open) }, last)
  if (kept !== last) setLast(kept)
  const counts = matches?.counts
  const places = useMemo(
    () => placesOf(kept, areas.data, m.areas_parkingLocations(), counts),
    [areas.data, counts, kept],
  )
  const empty = useEmptyGuidebook(blocks.data.length === 0)
  // The first sync: no rows are not an empty guidebook yet, and blocks can come before their areas.
  const early = blocks.data.length === 0 ? !empty : areas.data.length === 0
  if (matches == null || blocks.isLoading || areas.isLoading || early) return undefined
  return { areas: areas.data, places }
}

/** Whether the guidebook is known to hold no block, asked while a watched read has none. Read once its stream has synced: a watched read still holds its
 *  older, empty answer then, and a map shown on that answer can lose the move to the blocks that follow. */
function useEmptyGuidebook(none: boolean): boolean {
  const database = usePowerSync()
  const synced = useStatus().forStream({ name: 'map', parameters: null })?.subscription.hasSynced === true
  const [empty, setEmpty] = useState(false)
  useEffect(() => {
    if (!synced || !none) return
    let live = true
    void database.getOptional('select nid from blocks limit 1').then((row) => {
      if (live) setEmpty(row == null)
    })
    return () => {
      live = false
    }
  }, [database, none, synced])
  return empty
}

const AREAS = comparing<AreaRow>('nid', 'description', 'name', 'parent_fk', 'parking', 'type')
const BLOCKS = comparing<BlockRow>(
  'nid',
  'area',
  'area_fk',
  'description',
  'geolocation',
  'grade_counts',
  'name',
  'order',
  'region_fk',
)
