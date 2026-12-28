import { toSheetNav } from '@grnyte/shared/navigation/siblings'
import { json } from '@grnyte/shared/powersync/rows'
import { ROUTES_BY_ID_SQL } from '@grnyte/shared/powersync/sql'
import { orderRoutesByTopo, type OrderedLine } from '@grnyte/shared/topo/order'
import { blockTopoOf, topoIn, type RowTopo, type StoredPhoto } from '../../topo/data/topoQuery'
import { regionOf } from './regionOf'

/** A route as its page shows it. */
export interface RoutePage {
  /** The name is `undefined` until the block has arrived. */
  block: { id: number; name: string | undefined; topo?: RowTopo }
  createdBy: number | undefined
  /** Markdown. */
  description: string
  firstAscents: { name: string; userId: number | undefined }[]
  firstAscentYear: number | undefined
  /** The one its climbers give it. */
  gradeFk: number | undefined
  id: number
  /** Empty for a route without one. */
  name: string
  /** The one it was created with. */
  originalGradeFk: number | undefined
  pending: boolean
  rating: number
  /** Only for a reader of several, as on the web: to everybody else it says nothing. */
  region: string | undefined
  regionFk: number
  /** Every route of its block, itself too. */
  siblings: { id: number; name: string }[]
  /** Where its block is, for directions. */
  spot: undefined | { lat: number; long: number }
  tags: string[]
}

export interface RoutePageRow {
  /** JSON, as the three lists. */
  block: null | string
  block_fk: number
  /** JSON. */
  block_topo: null | string
  created_by: null | number
  description: null | string
  first_ascent_year: null | number
  first_ascents: string
  grade_fk: null | number
  name: null | string
  nid: number
  pending: null | number
  region: null | string
  region_fk: number
  siblings: string
  /** JSON. */
  spot: null | string
  tags: string
  user_grade_fk: null | number
  user_rating: null | number
}

/** The route in ?1, a JSON array of one id, with the routes of its block and where that is. */
export const ROUTE_PAGE_SQL = `select r.*, (select json_group_array(json_object('id', s.nid, 'name', coalesce(s.name, '')) order by s.nid)
    from routes s where s.block_fk = r.block_fk and s.deleted_at is null) as siblings,
    (select json_object('lat', g.lat, 'long', g.long) from blocks b join geolocations g on g.nid = b.geolocation_fk
      where b.nid = r.block_fk) as spot,
    ${topoIn('r.block_fk')} as block_topo,
    ${regionOf('r')}
  from (${ROUTES_BY_ID_SQL}) r`

/**
 * Previous and next on the block, in the order its topos draw the routes, so none before the topos are read. `href` is the
 * route's id: a step stays on the page, which then shows another route.
 */
export const siblingsOf = (route: RoutePage | undefined, topos: undefined | { lines: OrderedLine[] }[]) =>
  toSheetNav(route && topos && orderRoutesByTopo(route.siblings, topos), route?.id, String)

/** `word` names a block without a name, with its place among its area's: "Block 3", as the map does. */
// fallow-ignore-next-line complexity -- one default per column that may be empty
export function toRoutePage(row: null | RoutePageRow | undefined, word: string): RoutePage | undefined {
  if (row == null) return undefined
  const block = json<{ name: null | string; order: null | number }>(row.block)
  const climbers = json<{ firstAscensionist: null | { name: string; userFk: null | number } }[]>(row.first_ascents)
  return {
    block: {
      id: row.block_fk,
      name: block ? block.name || `${word} ${(block.order ?? 0) + 1}` : undefined,
      topo: blockTopoOf(json<StoredPhoto>(row.block_topo)),
    },
    createdBy: row.created_by ?? undefined,
    description: row.description?.trim() ?? '',
    firstAscents: (climbers ?? []).flatMap(({ firstAscensionist: climber }) =>
      climber == null ? [] : [{ name: climber.name, userId: climber.userFk ?? undefined }],
    ),
    firstAscentYear: row.first_ascent_year ?? undefined,
    gradeFk: row.user_grade_fk ?? undefined,
    id: row.nid,
    name: row.name ?? '',
    originalGradeFk: row.grade_fk ?? undefined,
    pending: row.pending === 1,
    rating: row.user_rating ?? 0,
    region: row.region || undefined,
    regionFk: row.region_fk,
    siblings: json<RoutePage['siblings']>(row.siblings) ?? [],
    spot: json<NonNullable<RoutePage['spot']>>(row.spot) ?? undefined,
    tags: (json<{ tagFk: string }[]>(row.tags) ?? []).map(({ tagFk }) => tagFk),
  }
}
