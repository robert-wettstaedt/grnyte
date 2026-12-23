import type { ParsedRouteFilter } from '@grnyte/shared/map/explore/filter'
import { ownRoutes } from '@grnyte/shared/map/explore/own'
import {
  answersFromSummary,
  countsFromRoutes,
  countsFromSummary,
  withoutRoutes,
  type Counts,
  type SummaryBlock,
} from '@grnyte/shared/map/explore/summary'
import { matchesText } from '@grnyte/shared/powersync/text'

/** The reader's ascents, by the account's id. */
export const OWN_ASCENTS_SQL = `select id, route_fk as routeFk, type from ascents
  where created_by = (select nid from users where auth_user_fk = ?1)`

/** The routes the reader has sent: an ascent names only its route, and the summaries are counted per block. */
export const SENT_ROUTES_SQL = `select distinct r.nid, r.block_fk as blockFk, r.user_grade_fk as gradeFk
  from ascents a join routes r on r.nid = a.route_fk
  where a.created_by = (select nid from users where auth_user_fk = ?1) and a.type <> 'attempt'`

export const FAVOURITES_SQL =
  'select route_fk as routeFk from favorites where auth_user_fk = ?1 and route_fk is not null'

/** A row of `ROUTE_MAP_SQL`. */
export interface RouteRow {
  block_fk: null | number
  description: null | string
  id: number
  name: null | string
  user_grade_fk: null | number
}

/** The answers of the reads that {@link readsOf} asks for, empty where it asks for none. */
export interface Rows {
  ascents: readonly { id?: string; routeFk: number; type: string }[]
  favourites: readonly { routeFk: number }[]
  routes: readonly RouteRow[]
  sent: readonly { blockFk: number; gradeFk: null | number; nid?: number }[]
}

/** The shortest text that is searched for among the routes. */
const MIN_SEARCH = 2

/** The routes a filter keeps, counted per block, and the blocks holding one of them that the search matches. */
export function matchesOf(
  parsed: ParsedRouteFilter,
  search: string,
  blocks: readonly SummaryBlock[],
  { ascents, favourites, routes, sent }: Rows,
): { counts: Counts; routeBlocks: Set<number> } {
  const keeps = ownRoutes(
    parsed,
    ascents,
    favourites.map(({ routeFk }) => routeFk),
  )
  const kept = routes.filter(({ id }) => keeps(id))
  const found = search.length < MIN_SEARCH ? [] : kept.filter(matchesText({ content: search }))
  const routeBlocks = new Set(found.flatMap(({ block_fk }) => block_fk ?? []))

  if (!answersFromSummary(parsed)) {
    const rows = kept.map(({ block_fk, user_grade_fk }) => ({ blockFk: block_fk, gradeFk: user_grade_fk }))
    return { counts: countsFromRoutes(rows), routeBlocks }
  }
  const all = countsFromSummary(blocks, parsed.filter)
  if (parsed.ascentStatus !== 'todo') return { counts: all, routeBlocks }
  const own = sent.map(({ blockFk, gradeFk }) => ({ blockFk, gradeFk: gradeFk ?? undefined }))
  return { counts: withoutRoutes(all, own, parsed.filter), routeBlocks }
}

/** Which reads a filter and a search need, beside the blocks' summaries. */
export function readsOf(parsed: ParsedRouteFilter, search: string) {
  const summed = answersFromSummary(parsed)
  const routes = !summed || search.length >= MIN_SEARCH
  return {
    ascents: routes && parsed.ascentStatus !== undefined,
    favourites: routes && parsed.favoritesOnly,
    routes,
    sent: summed && parsed.ascentStatus === 'todo',
  }
}

/** The synced streams an answer needs before it is whole: the blocks come first, then the routes. */
export function streamsOf(parsed: ParsedRouteFilter, search: string): string[] {
  const { ascents, favourites, routes, sent } = readsOf(parsed, search)
  return [
    'map',
    ...(routes || sent ? ['guidebook'] : []),
    ...(ascents || favourites || sent || parsed.filter.hasBeta ? ['region_activity'] : []),
  ]
}
