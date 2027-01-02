import { narrowBlocks, type OpenEntity } from '@grnyte/shared/map/explore/narrow'
import type { Counts, SummaryBlock } from '@grnyte/shared/map/explore/summary'
import { PARKING_ZOOMS, sectorBlockZooms } from '@grnyte/shared/map/markers/fade'
import type { LonLat } from '@grnyte/shared/map/markers/hull'
import { roomZooms } from '@grnyte/shared/map/markers/room'
import { areaShapes, crowdedTops } from '@grnyte/shared/map/markers/shapes'
import type { TapTarget } from '@grnyte/shared/map/markers/tap'
import type { KindName } from '../../../ui/kind/kind'
import { keptOutline } from './outlines'

/** The marker of a place, as the map keys it. A route has none of its own. */
export const markerKey = (kind: Exclude<KindName, 'route'>, id: number) =>
  `${kind === 'block' ? 'block' : 'area'}-${id}`

/** The kind in a key, before its first dash. */
export const keyKind = (key: string) => key.slice(0, key.indexOf('-'))

/** The number in a key, after its first dash: a row made on this device has a negative one. */
export const idOf = (key: string) => Number(key.slice(key.indexOf('-') + 1))

/** A row of `AREA_MAP_SQL`, as far as the map reads it. */
export interface AreaRow {
  description?: null | string
  name: string
  nid: number
  parent_fk: null | number
  /** JSON: the area's parking spots, each with `nid`, `lat` and `long`. */
  parking: null | string
  type: null | string
}

/** A row of `MAP_SQL`, as far as the map reads it. */
export interface BlockRow {
  /** JSON: the block's area with one parent. */
  area: null | string
  area_fk: null | number
  description?: null | string
  /** JSON: `estimated`, `lat`, `long`. */
  geolocation: null | string
  /** JSON: routes per grade id, and under `none` those without a grade. */
  grade_counts: null | string
  name: null | string
  nid: number
  order: null | number
  region_fk: number
}

/** A block with a location, as {@link narrow} searches it. */
export interface Located {
  /** Every area it is in, up to the root. */
  areas: { id: number }[]
  block: Spot
  description: string
  id: number
  name: string
}

/** One thing the map draws: an area or sector with its outline, a block or a parking spot. */
export interface Place extends TapTarget {
  at: LonLat
  /** Its routes. */
  count: number
  estimated?: boolean
  grades: Map<number, number>
  /** For an area or sector: a closed ring. */
  hull?: LonLat[]
  id: number
  /** An area or sector whose blocks sit on one spot: once its block shows there is nothing left to outline. */
  lone?: boolean
  name: string
  /** What a block's marker shows. */
  text?: string
}

interface Ref {
  id: number
  name: string
  parentFk?: null | number
  type: null | string
}

interface Spot {
  /** Its own area with one parent, as the marker rules read it: not the whole way to the root. */
  areas: Ref[]
  at: LonLat
  count: number
  estimated: boolean
  grades: Map<number, number>
  id: number
  name: string
  regionFk: number
}

const NO_GRADES = new Map<number, number>()

const parse = <T>(text: null | string): T | undefined => (text == null ? undefined : (JSON.parse(text) as T))

/** What the search and the filter leave of the map. */
export interface Narrowing {
  /** The routes the filter keeps, per block. Absent without a filter. */
  counts?: Counts
  /** Never hidden. */
  open: OpenEntity
  /** Blocks holding a route the search matches. */
  routeBlocks: ReadonlySet<number>
  search: string
}

/** The blocks that have a location. `word` names a nameless one. */
export function locate(blockRows: readonly BlockRow[], areaRows: readonly AreaRow[], word: string): Located[] {
  const parents = new Map(areaRows.map(({ nid, parent_fk }) => [nid, parent_fk]))
  const chainOf = (id: null | number | undefined): { id: number }[] =>
    id == null ? [] : [{ id }, ...chainOf(parents.get(id))]
  return blockRows.flatMap((row) => {
    const block = spotOf(row, word)
    if (block == null) return []
    const { id, name } = block
    return [{ areas: chainOf(row.area_fk), block, description: row.description ?? '', id, name }]
  })
}

/** The blocks left. An open area keeps those at any depth below it. `previous` comes back where it holds the same. */
export function narrow(
  blocks: Located[],
  areaRows: readonly AreaRow[],
  { counts, open, routeBlocks, search }: Narrowing,
  previous?: Located[],
): Located[] {
  return narrowBlocks({
    areas: areaRows.map(({ description, name, nid }) => ({ description: description ?? '', id: nid, name })),
    blocks,
    filterActive: counts != null,
    open,
    previous,
    routeBlocks,
    routeCountByBlock: counts?.routeCountByBlock ?? new Map(),
    search,
  })
}

/** Everything the map draws: `blocks` with the areas around them, and all parking. `counts` replaces the blocks' own. */
export function placesOf(blocks: Located[], areaRows: readonly AreaRow[], parking: string, counts?: Counts): Place[] {
  const areaById = new Map(
    areaRows.map((row): [number, Ref] => [
      row.nid,
      { id: row.nid, name: row.name, parentFk: row.parent_fk, type: row.type },
    ]),
  )
  const spots = blocks.map(({ block }) => (counts == null ? block : counted(block, counts)))
  // Hermes has no `Map.groupBy`.
  const regions = new Map<number, Spot[]>()
  for (const block of spots) {
    const region = regions.get(block.regionFk)
    if (region == null) regions.set(block.regionFk, [block])
    else region.push(block)
  }
  const tops = new Map([...regions.values()].flatMap((region) => [...crowdedTops(region, areaById)]))

  const shapes = areaShapes(spots, tops).map(({ area, blocks: inside, zooms }): Place => {
    const { centre, hull, kind, lone } = keptOutline(
      area.id,
      inside.map(({ at }) => at),
      area.type,
      zooms.holdsAreas,
    )
    const grades = new Map<number, number>()
    for (const block of inside) for (const [grade, n] of block.grades) grades.set(grade, (grades.get(grade) ?? 0) + n)
    return {
      at: centre,
      count: inside.reduce((sum, block) => sum + block.count, 0),
      grades: new Map([...grades].sort(([a], [b]) => a - b)),
      hull,
      id: area.id,
      key: markerKey(kind, area.id),
      kind,
      lone,
      name: area.name,
      zooms,
    }
  })

  const full = [...regions.values()].flatMap((region) => {
    const rooms = roomZooms(region)
    return region.map((block, i): Place => {
      return {
        at: block.at,
        count: block.count,
        estimated: block.estimated,
        grades: NO_GRADES,
        id: block.id,
        key: markerKey('block', block.id),
        kind: 'block',
        name: block.name,
        room: rooms[i],
        text: block.estimated ? '?' : String(block.count),
        zooms: sectorBlockZooms(tops.has(block.id)),
      }
    })
  })

  const parkings = new Map<number, Place>()
  for (const row of areaRows) {
    for (const spot of parse<{ lat: number; long: number; nid: number }[]>(row.parking) ?? []) {
      parkings.set(spot.nid, parkingPlace(spot, parking))
    }
  }
  return [...shapes, ...full, ...parkings.values()]
}

const counted = (block: Spot, { gradeCountByBlock, routeCountByBlock }: Counts): Spot => ({
  ...block,
  count: routeCountByBlock.get(block.id) ?? 0,
  grades: gradeCountByBlock.get(block.id) ?? NO_GRADES,
})

function spotOf(row: BlockRow, word: string): Spot | undefined {
  const spot = parse<{ estimated: number; lat: number; long: number }>(row.geolocation)
  if (spot == null) return undefined
  const area = parse<Ref & { parent?: null | Ref }>(row.area)
  const { gradeCounts, routeCount } = summaryOf(row)
  return {
    // Outermost first, as `areaShapes` reads them.
    areas: area == null ? [] : [...(area.parent == null ? [] : [area.parent]), area],
    at: [spot.long, spot.lat],
    count: routeCount,
    estimated: spot.estimated === 1,
    grades: gradeCounts,
    id: row.nid,
    name: row.name || `${word} ${(row.order ?? 0) + 1}`,
    regionFk: row.region_fk,
  }
}

const parkingPlace = (spot: { lat: number; long: number; nid: number }, name: string): Place => ({
  at: [spot.long, spot.lat],
  count: 0,
  grades: NO_GRADES,
  id: spot.nid,
  key: `parking-${spot.nid}`,
  kind: 'parking',
  name,
  zooms: PARKING_ZOOMS,
})

/** A block's routes, per grade and in all: one without a grade counts in all only. */
export function summaryOf({ grade_counts, nid }: Pick<BlockRow, 'grade_counts' | 'nid'>): SummaryBlock {
  const gradeCounts = new Map<number, number>()
  let routeCount = 0
  for (const [grade, routes] of Object.entries(parse<Record<string, number>>(grade_counts) ?? {})) {
    routeCount += routes
    if (grade !== 'none') gradeCounts.set(Number(grade), routes)
  }
  return { gradeCounts, id: nid, routeCount }
}
