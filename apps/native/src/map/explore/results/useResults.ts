import { useQuery, useStatus } from '@powersync/react'
import { useMemo, useState } from 'react'
import { useLater } from '../../../loading/useLater'
import { m } from '../../../paraglide/messages'
import { comparing, NOTHING_SQL } from '../../rows'
import {
  AREAS_SQL,
  BLOCKS_SQL,
  likeOf,
  REGIONS_SQL,
  resultsOf,
  ROUTES_SQL,
  stateOf,
  type Result,
  type Rows,
} from './find'

// Short: the reads are quick, and the list should follow the typing.
const SEARCH_MS = 100
const STREAMS = ['map', 'guidebook']
/** How many letters a text needs before routes are searched. */
const ROUTES_FROM = 2

const TEXT = ['description', 'name', 'regionFk'] as const
const AREAS = { rowComparator: comparing<Rows['areas'][number]>('id', ...TEXT, 'parent', 'type') }
const BLOCKS = { rowComparator: comparing<Rows['blocks'][number]>('id', ...TEXT, 'area', 'order') }
const ROUTES = {
  rowComparator: comparing<Rows['routes'][number]>('id', ...TEXT, 'block', 'blockFk', 'gradeFk', 'rating'),
}
const REGIONS = { rowComparator: comparing<Rows['regions'][number]>('nid', 'name') }

/** The search list for the text in the field, live. `results` keeps the last whole answer while the next is read. */
// fallow-ignore-next-line complexity -- CRAP only: a hook over live reads, its rules are tested beside it
export function useResults(typed: string): {
  /** The answer is not for the text in the field yet. */
  pending: boolean
  results: readonly Result[]
  /** The text `results` answer. */
  search?: string
  state: ReturnType<typeof stateOf>
} {
  const search = useLater(typed.trim(), SEARCH_MS)
  const read = (sql: string): [string, string[]] =>
    search === '' || sql === NOTHING_SQL ? [NOTHING_SQL, []] : [sql, [likeOf(search)]]
  const areas = useQuery<Rows['areas'][number]>(...read(AREAS_SQL), AREAS)
  const blocks = useQuery<Rows['blocks'][number]>(...read(BLOCKS_SQL), BLOCKS)
  // One letter matches most routes of a large region, and handing those over takes a phone seconds.
  const routes = useQuery<Rows['routes'][number]>(
    ...read(search.length < ROUTES_FROM ? NOTHING_SQL : ROUTES_SQL),
    ROUTES,
  )
  const regions = useQuery<Rows['regions'][number]>(REGIONS_SQL, [], REGIONS)

  // Rows of the query before never meet a new text.
  const ready = [areas, blocks, routes, regions].every(
    (one) => !one.isLoading && one.fetchReason !== 'settings-changed',
  )
  const word = m.common_block()
  const answer = useMemo(() => {
    if (!ready) return undefined
    const rows = { areas: areas.data, blocks: blocks.data, regions: regions.data, routes: routes.data }
    return { results: resultsOf(search, rows, word), search }
  }, [ready, search, areas.data, blocks.data, routes.data, regions.data, word])
  const [last, setLast] = useState(answer)
  if (answer != null && answer !== last) setLast(answer)

  const status = useStatus()
  const synced = STREAMS.every((name) => status.forStream({ name, parameters: null })?.subscription.hasSynced === true)
  const shown = answer ?? last
  return {
    pending: shown?.search !== typed.trim(),
    results: shown?.results ?? [],
    search: shown?.search,
    state: stateOf(typed, shown, synced),
  }
}
