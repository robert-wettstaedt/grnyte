import { narrowedList, sqlResource } from '$lib/sync/powersync/live/resource.svelte'
import { holdWhileDeleting } from '$lib/sync/resource/deleting.svelte'
import type { QueryResource } from '$lib/sync/resource/resource.svelte'
import { sortByName } from '$lib/ui/i18n/collator'
import { areaToken } from '@grnyte/shared/entities/guidebook/area/areaIds'
import type { RouteFilter } from '@grnyte/shared/map/explore/filter'
import { filterParameters } from '@grnyte/shared/map/explore/parameters'
import { json, toZeroRow } from '@grnyte/shared/powersync/rows'
import { ROUTE_LIST_SQL, ROUTE_MAP_SQL, ROUTES_BY_ID_SQL } from '@grnyte/shared/powersync/sql'
import { matchesText } from '@grnyte/shared/powersync/text'
import { toRouteDetail, toRouteListItem, type RouteListRow } from './mapper'

export interface RouteListFilter extends RouteFilter {
  areaId?: number
  content?: string
  /** Only routes whose name starts with this (case-insensitive). */
  namePrefix?: string
  /** Cap the result set (e.g. a search preview). */
  pageSize?: number
  /** Find routes whose description references the given `!type:id!` token (backlinks). */
  references?: string
  /** Scope to one region, for the counts that are only meaningful per region. */
  regionFk?: number
  /** Ordering (pairs with `sortOrder`); by id otherwise. */
  sort?: 'createdAt' | 'firstAscentYear' | 'grade' | 'name' | 'rating'
  sortOrder?: 'asc' | 'desc'
}

/** A `ROUTE_LIST_SQL` row: the route's columns, its related rows as JSON text. */
export type SyncedRoute = Record<string, unknown> & {
  block: null | string
  description?: null | string
  first_ascents: string
  name?: null | string
  tags: string
  topo_routes: string
}

type MapRow = {
  area_ids: string
  block_fk: number
  description: null | string
  id: number
  // NOT NULL in Postgres (`baseFields`); the synced SQLite column is typed loosely.
  name: string
  user_grade_fk: null | number
}

// The column each sort orders by, then its tie-breaks, as Zero's `listRoutes` ordered them.
const SORTS = {
  createdAt: ['r.created_at', ''],
  firstAscentYear: ['r.first_ascent_year', ''],
  grade: ['r.user_grade_fk', ', r.user_rating desc'],
  name: ['r.name', ''],
  rating: ['r.user_rating', ', r.user_grade_fk asc'],
} as const

const hasText = (filter: RouteListFilter) =>
  filter.content != null || filter.namePrefix != null || filter.references != null

const parametersOf = (filter: RouteListFilter) =>
  filterParameters(filter, {
    areaToken: filter.areaId == null ? undefined : areaToken(filter.areaId),
    regionFk: filter.regionFk,
  })

// Beta lives on ascents' files too, which the region activity stream carries.
const streamsOf = (filter: RouteListFilter) => (filter.hasBeta ? ['guidebook', 'region_activity'] : 'guidebook')

/** A synced route with its related rows, as `toRouteListItem` reads it. */
export function toRouteRow(row: SyncedRoute): RouteListRow {
  return {
    ...toZeroRow<RouteListRow>('routes', row),
    block: json<RouteListRow['block']>(row.block) ?? undefined,
    firstAscents: json<RouteListRow['firstAscents']>(row.first_ascents) ?? [],
    tags: json<RouteListRow['tags']>(row.tags) ?? [],
    topoRoutes: json<RouteListRow['topoRoutes']>(row.topo_routes) ?? [],
  }
}

const byIds = <TOut>(ids: () => number[], select: (rows: SyncedRoute[]) => TOut, enabled?: () => boolean) =>
  sqlResource(
    () => ROUTES_BY_ID_SQL,
    () => [JSON.stringify(ids())],
    select,
    () => 'guidebook',
    { enabled },
  )

/** The routes beneath an area for its sub-area card: the slim map rows, which carry what the card reads. */
export function areaRouteList(filter: () => RouteListFilter) {
  return routeMapList(filter)
}

export function routeDetail(id: () => number, opts?: { enabled?: () => boolean }) {
  const route = byIds(
    () => [id()],
    (rows) => (rows[0] == null ? undefined : toRouteDetail(toRouteRow(rows[0]))),
    opts?.enabled,
  )
  return holdWhileDeleting(route, 'routes', id)
}

/** {@link routeList} with each route's first ascents and raw values, for the merge sheet. */
export function routeDetailList(filter: () => RouteListFilter, opts?: { enabled?: () => boolean }) {
  return routeRows(filter, toRouteDetail, opts)
}

/**
 * Routes with tags, first ascents, block and topo. A text search matches the bare rows in JS, then reads the related
 * rows of the hits only: building them for the whole region cost 300 ms at 4x throttle, the bare rows 60 (D1).
 */
export function routeList(filter: () => RouteListFilter = () => ({}), opts?: { enabled?: () => boolean }) {
  return routeRows(filter, toRouteListItem, opts)
}

/** Slim route rows for the map (no related rows). `name` is raw, for search matching only. */
export function routeMapList(filter: () => RouteListFilter = () => ({}), opts?: { enabled?: () => boolean }) {
  const parameters = $derived(parametersOf(filter()))
  return sqlResource(
    () => ROUTE_MAP_SQL,
    () => parameters,
    (rows: MapRow[]) =>
      rows.filter(matchesText(filter())).map((row) => ({
        areaIds: row.area_ids,
        blockFk: row.block_fk,
        gradeFk: row.user_grade_fk ?? undefined,
        id: row.id,
        name: row.name,
      })),
    () => streamsOf(filter()),
    opts,
  )
}

/**
 * Full route rows (with topo) for a set of ids: the profile's project and
 * favorite lists hydrate their derived id sets through this. Skipped while the
 * id set is empty; callers reorder the result by their own list.
 */
export function routesByIds(ids: () => number[], opts?: { enabled?: () => boolean }) {
  return byIds(
    ids,
    (rows) => rows.map((row) => toRouteListItem(toRouteRow(row))),
    () => ids().length > 0 && (opts?.enabled?.() ?? true),
  )
}

function routeRows<T extends { id: number }>(
  filter: () => RouteListFilter,
  map: (row: RouteListRow) => T,
  opts?: { enabled?: () => boolean },
): QueryResource<T[]> {
  const order = $derived.by(() => {
    const { sort, sortOrder } = filter()
    const by = sort != null && sortOrder != null && Object.hasOwn(SORTS, sort) ? SORTS[sort] : undefined
    return by == null ? 'order by r.nid' : `order by ${by[0]} ${sortOrder === 'desc' ? 'desc' : 'asc'}${by[1]}, r.nid`
  })
  // Text, and names in the reader's language (SQLite compares bytes), are matched and ordered in JS over bare rows.
  const byName = $derived(filter().sort === 'name')
  const text = $derived(hasText(filter()) || byName)
  const enabled = () => opts?.enabled?.() !== false
  const toItems = (rows: SyncedRoute[]) => rows.map((row) => map(toRouteRow(row)))

  const all = sqlResource(
    () => `${ROUTE_LIST_SQL} ${order} limit ?10`,
    () => [...parametersOf(filter()), filter().pageSize ?? -1],
    toItems,
    () => streamsOf(filter()),
    { enabled: () => !text && enabled() },
  )
  const hits = sqlResource(
    // By name, JS orders the rows; SQLite would sort the region by bytes only for that to be thrown away.
    () => `${ROUTE_MAP_SQL} ${byName ? 'order by r.nid' : order}`,
    () => parametersOf(filter()),
    (rows: MapRow[]) => {
      const matched = rows.filter(matchesText(filter()))
      const named = byName ? sortByName(matched, (row) => row.id, filter().sortOrder) : matched
      return named.slice(0, filter().pageSize).map((row) => row.id)
    },
    () => streamsOf(filter()),
    { enabled: () => text && enabled() },
  )
  const found = byIds(
    () => hits.data,
    toItems,
    () => text && enabled() && hits.data.length > 0,
  )

  return narrowedList(() => text, all, hits, found)
}
