import { countsFromSummary, totalsOf } from '@grnyte/shared/map/explore/summary'
import { json } from '@grnyte/shared/powersync/rows'
import { bestTopo } from '@grnyte/shared/topo/best'
import { regionOf } from '../../../../route/data/regionOf'
import { blockTopoOf, topoIn, toposIn, toposOf, type RowTopo, type StoredPhoto } from '../../../../topo/data/topoQuery'
import type { KindName } from '../../../../ui/kind/kind'
import { summaryOf } from '../../../markers/places/places'

/** What a place's page shows: who it belongs to and what it holds. */
export interface Details {
  areas: PlaceLink[]
  blocks: PlaceLink[]
  /** Markdown, '' for none. */
  description: string
  /** Routes per grade id, of all that lies below an area. One without a grade counts in `routeCount` only. */
  grades: ReadonlyMap<number, number>
  kind: 'area' | 'block' | 'parking' | 'sector'
  /** Whether the map can show it. */
  located: boolean
  name: string
  /** What the more menu's rules ask, of an area, a sector or a block. */
  owner?: { createdBy: null | number; regionFk: number }
  parent?: PlaceLink
  /** Only for a reader of several, as on a route's page. */
  region?: string
  routeCount: number
  routes: RouteLink[]
  spot?: { lat: number; long: number }
  /** False for an area that holds nothing yet, which its first child makes an area or a sector. */
  typed: boolean
}

/** One row for every kind of place, with what a kind does not have left out. Lists are JSON. */
export interface DetailsRow {
  areas?: string
  blocks?: string
  /** One per block, as JSON. */
  counts: string
  created_by?: null | number
  description?: null | string
  located: number
  name: null | string
  order?: number
  parent: null | string
  region?: null | string
  region_fk?: number
  routes?: string
  spot?: null | string
  /** Of a block, with every line. */
  topos?: null | string
  type?: null | string
}

export interface PlaceLink {
  /** Such as `area-7`, as the sheet opens it. */
  key: string
  kind: Exclude<KindName, 'route'>
  name: string
  /** Only a block's: one block's photo does not stand for an area. */
  topo?: RowTopo
}

/** A route has no place on the map: it opens its page. */
export interface RouteLink {
  /** The one its climbers give it. */
  gradeFk?: number
  id: number
  kind: 'route'
  name: string
  rating: number
  /** The one its page shows. None for a route that is not drawn. */
  topo?: RowTopo
}

interface Named {
  grade?: null | number
  id: number
  name: null | string
  order?: number
  rating?: null | number
  topo?: null | StoredPhoto
  type?: null | string
}

// Subqueries for the reason `MAP_SQL` gives: through PowerSync's views a join would scan.
const BLOCK_LIST = `(select json_group_array(json_object('id', b.nid, 'name', b.name, 'order', b."order", 'topo', json(${topoIn('b.nid')})) order by b."order", b.nid)
  from blocks b where b.area_fk = a.nid)`
const PARENT = (column: string) =>
  `(select json_object('id', p.nid, 'name', p.name, 'type', p.type) from areas p where p.nid = ${column})`

/** The area asked for and every area under it. */
const BELOW = `with recursive below (nid) as (select ?1 union select c.nid from below join areas c on c.parent_fk = below.nid)`

const SQL = {
  area: `select a.name, a.type, a.description, a.region_fk, a.created_by, ${regionOf('a')}, ${PARENT('a.parent_fk')} as parent, ${BLOCK_LIST} as blocks,
      (select json_group_array(json_object('id', c.nid, 'name', c.name, 'type', c.type) order by c.name collate nocase, c.nid)
        from areas c where c.parent_fk = a.nid) as areas,
      (${BELOW} select json_group_array(b.grade_counts) from blocks b where b.area_fk in (select nid from below)) as counts,
      exists (
        ${BELOW} select 1 from blocks b where b.area_fk in (select nid from below) and b.geolocation_fk is not null
      ) as located
    from areas a where a.nid = ?1`,
  block: `select b.name, b."order", b.region_fk, b.created_by, ${regionOf('b')}, ${PARENT('b.area_fk')} as parent, json_array(b.grade_counts) as counts,
      (select json_group_array(json_object('id', r.nid, 'name', r.name, 'grade', r.user_grade_fk, 'rating', r.user_rating)
        order by r.name collate nocase, r.nid) from routes r where r.block_fk = b.nid) as routes,
      ${toposIn('b.nid')} as topos,
      (select json_object('lat', g.lat, 'long', g.long) from geolocations g where g.nid = b.geolocation_fk) as spot,
      b.geolocation_fk is not null as located
    from blocks b where b.nid = ?1`,
  parking: `select null as name, ${regionOf('g')}, ${PARENT('g.area_fk')} as parent, '[]' as counts, 1 as located,
      json_object('lat', g.lat, 'long', g.long) as spot
    from geolocations g where g.nid = ?1 and g.area_fk is not null`,
}

type Kind = keyof typeof SQL
const kindOf = (key: string) => key.split('-')[0] as Kind
/** The number in a key. */
export const idOf = (key: string) => Number(key.split('-')[1])

const shownKind = (kind: Kind, type: DetailsRow['type']) => (kind === 'area' && type === 'sector' ? 'sector' : kind)
const isTyped = (kind: Kind, type: DetailsRow['type']) => kind !== 'area' || type != null

export function detailsOf(
  key: string,
  row: DetailsRow | null | undefined,
  words: { block: string; parking: string; unnamed: string },
): Details | undefined {
  if (row == null) return undefined
  const kind = kindOf(key)
  // As the map names it.
  const blockName = ({ name, order }: Omit<Named, 'id'>) => name || `${words.block} ${(order ?? 0) + 1}`
  const areaLink = ({ id, name, type }: Named): PlaceLink => ({
    key: `area-${id}`,
    kind: type === 'sector' ? 'sector' : 'area',
    name: name || words.unnamed,
  })
  const parent = json<Named>(row.parent)
  // Every block counts, so the index stands for its id.
  const blocks = (json<(null | string)[]>(row.counts) ?? []).map((grade_counts, nid) =>
    summaryOf({ grade_counts, nid }),
  )
  const { countByGrade: grades, total: routeCount } = totalsOf(countsFromSummary(blocks, {}))
  return {
    areas: (json<Named[]>(row.areas) ?? []).map(areaLink),
    blocks: (json<Named[]>(row.blocks) ?? []).map((block) => ({
      key: `block-${block.id}`,
      kind: 'block',
      name: blockName(block),
      topo: blockTopoOf(block.topo),
    })),
    description: row.description ?? '',
    grades,
    kind: shownKind(kind, row.type),
    located: row.located === 1,
    name: kind === 'block' ? blockName(row) : kind === 'parking' ? words.parking : row.name || words.unnamed,
    owner: row.region_fk == null ? undefined : { createdBy: row.created_by ?? null, regionFk: row.region_fk },
    parent: parent ? areaLink(parent) : undefined,
    region: row.region || undefined,
    routeCount,
    routes: routesOf(row, words.unnamed),
    spot: json<NonNullable<Details['spot']>>(row.spot) ?? undefined,
    typed: isTyped(kind, row.type),
  }
}

/** A key that names no kind of place, such as one from a mistyped link, finds nothing. */
export function detailsQuery(key: string): { parameters: number[]; sql: string } {
  const sql = Object.hasOwn(SQL, kindOf(key)) ? SQL[kindOf(key)] : `${SQL.block} and false`
  return { parameters: [idOf(key)], sql }
}

function routesOf(row: DetailsRow, unnamed: string): RouteLink[] {
  const topos = toposOf(row.topos)
  return (json<Named[]>(row.routes) ?? []).map(({ grade, id, name, rating }) => ({
    gradeFk: grade ?? undefined,
    id,
    kind: 'route',
    name: name || unnamed,
    rating: rating ?? 0,
    topo: bestTopo(topos, id),
  }))
}
