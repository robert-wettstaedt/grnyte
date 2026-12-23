import { isParsedFilterActive, type ParsedRouteFilter } from '@grnyte/shared/map/explore/filter'
import { filterParameters } from '@grnyte/shared/map/explore/parameters'
import { totalsOf, type Counts } from '@grnyte/shared/map/explore/summary'
import { ROUTE_MAP_SQL } from '@grnyte/shared/powersync/sql'
import { useQuery, useStatus } from '@powersync/react'
import { useEffect, useMemo, useState } from 'react'
import { useSignedIn } from '../../../sync/collections'
import { summaryOf, type BlockRow } from '../../markers/places/places'
import { comparing } from '../../rows'
import {
  FAVOURITES_SQL,
  matchesOf,
  OWN_ASCENTS_SQL,
  readsOf,
  SENT_ROUTES_SQL,
  streamsOf,
  type RouteRow,
  type Rows,
} from './matches'

/** The answer for one filter and one search. */
export interface Matches {
  /** Per block. Absent without a filter. */
  counts?: Counts
  routeBlocks: ReadonlySet<number>
  search: string
  totals: ReturnType<typeof totalsOf>
}

const SEARCH_MS = 250
// `useQuery` cannot be switched off, so a read that is not needed asks for no rows.
const NOTHING_SQL = 'select id from users where 0'

type Summary = Pick<BlockRow, 'grade_counts' | 'nid'>
const SUMMARIES = { rowComparator: comparing<Summary>('nid', 'grade_counts') }
const ROUTES = { rowComparator: comparing<RouteRow>('id', 'block_fk', 'description', 'name', 'user_grade_fk') }
const ASCENTS = { rowComparator: comparing<Rows['ascents'][number]>('id', 'routeFk', 'type') }
const FAVOURITES = { rowComparator: comparing<Rows['favourites'][number]>('routeFk') }
const SENT = { rowComparator: comparing<Rows['sent'][number]>('nid', 'blockFk', 'gradeFk') }

/** What a filter and a search leave, live. `matches` keeps the last whole answer while the next is read. `synced`
 *  is false while routes or ascents the answer needs are still on their way to the device. */
// fallow-ignore-next-line complexity -- CRAP only: a hook over live reads, its rules are tested beside it
export function useMatches(filter: ParsedRouteFilter, typed = ''): { matches?: Matches; synced: boolean } {
  const { account } = useSignedIn()
  const search = useLater(typed.trim())
  const { ascents, favourites, ready, routes, sent, summaries } = useReads(filter, search, account)
  const answer = useMemo((): Matches | undefined => {
    if (!ready) return undefined
    const { counts, routeBlocks } = matchesOf(filter, search, summaries.map(summaryOf), {
      ascents,
      favourites,
      routes,
      sent,
    })
    const totals = totalsOf(counts)
    return { counts: isParsedFilterActive(filter) ? counts : undefined, routeBlocks, search, totals }
  }, [ready, filter, search, summaries, routes, ascents, favourites, sent])
  const [last, setLast] = useState(answer)
  if (ready && answer !== last) setLast(answer)

  const status = useStatus()
  const synced = streamsOf(filter, search).every(
    (name) => status.forStream({ name, parameters: null })?.subscription.hasSynced === true,
  )
  return { matches: answer ?? last, synced }
}

/** `value` once it has stood still. */
function useLater(value: string): string {
  const [later, setLater] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setLater(value), SEARCH_MS)
    return () => clearTimeout(timer)
  }, [value])
  return later
}

/** The rows the answer is built from. `ready` once all of them belong to this filter and this search. */
function useReads(filter: ParsedRouteFilter, search: string, account: string) {
  const reads = readsOf(filter, search)
  const mine = (wanted: boolean, sql: string): [string, string[]] => (wanted ? [sql, [account]] : [NOTHING_SQL, []])

  const summaries = useQuery<Summary>('select nid, grade_counts from blocks', [], SUMMARIES)
  const routes = useQuery<RouteRow>(
    reads.routes ? ROUTE_MAP_SQL : NOTHING_SQL,
    reads.routes ? filterParameters(filter.filter) : [],
    ROUTES,
  )
  const ascents = useQuery<Rows['ascents'][number]>(...mine(reads.ascents, OWN_ASCENTS_SQL), ASCENTS)
  const favourites = useQuery<Rows['favourites'][number]>(...mine(reads.favourites, FAVOURITES_SQL), FAVOURITES)
  const sent = useQuery<Rows['sent'][number]>(...mine(reads.sent, SENT_ROUTES_SQL), SENT)

  // Rows of the query before never meet a new filter.
  const ready = [summaries, routes, ascents, favourites, sent].every(
    (one) => !one.isLoading && one.fetchReason !== 'settings-changed',
  )
  return {
    ascents: ascents.data,
    favourites: favourites.data,
    ready,
    routes: routes.data,
    sent: sent.data,
    summaries: summaries.data,
  }
}
