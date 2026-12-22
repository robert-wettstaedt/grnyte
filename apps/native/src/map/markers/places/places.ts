import { PARKING_ZOOMS, sectorBlockZooms } from '@grnyte/shared/map/markers/fade'
import { outlineOf, type LonLat } from '@grnyte/shared/map/markers/hull'
import { roomZooms } from '@grnyte/shared/map/markers/room'
import { areaShapes, crowdedTops } from '@grnyte/shared/map/markers/shapes'
import type { TapTarget } from '@grnyte/shared/map/markers/tap'

/** A row of `AREA_MAP_SQL`, as far as the map reads it. */
export interface AreaRow {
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
  /** JSON: `estimated`, `lat`, `long`. */
  geolocation: null | string
  /** JSON: routes per grade id, and under `none` those without a grade. */
  grade_counts: null | string
  name: null | string
  nid: number
  order: null | number
  region_fk: number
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

interface Located {
  areas: Ref[]
  at: LonLat
  count: number
  estimated: boolean
  grades: Map<number, number>
  id: number
  name: string
  regionFk: number
}

interface Ref {
  id: number
  name: string
  parentFk?: null | number
  type: null | string
}

const NO_GRADES = new Map<number, number>()

const parse = <T>(text: null | string): T | undefined => (text == null ? undefined : (JSON.parse(text) as T))

/** Everything the map draws from the map's two reads. `copy` holds the words for a nameless block and for parking. */
export function placesOf(
  blockRows: readonly BlockRow[],
  areaRows: readonly AreaRow[],
  copy: { block: string; parking: string },
): Place[] {
  const blocks = blockRows.map((row) => located(row, copy.block)).filter((block) => block != null)
  const areaById = new Map(
    areaRows.map((row): [number, Ref] => [
      row.nid,
      { id: row.nid, name: row.name, parentFk: row.parent_fk, type: row.type },
    ]),
  )
  // Hermes has no `Map.groupBy`.
  const regions = new Map<number, Located[]>()
  for (const block of blocks) regions.set(block.regionFk, [...(regions.get(block.regionFk) ?? []), block])
  const tops = new Map([...regions.values()].flatMap((region) => [...crowdedTops(region, areaById)]))

  const shapes = areaShapes(blocks, tops).map(({ area, blocks: inside, zooms }): Place => {
    const { centre, hull, kind, lone } = outlineOf(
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
      key: `area-${area.id}`,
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
        key: `block-${block.id}`,
        kind: 'block',
        name: block.name,
        room: rooms[i],
        text: block.estimated ? '?' : String(block.count),
        zooms: sectorBlockZooms(tops.has(block.id)),
      }
    })
  })

  const spots = new Map<number, Place>()
  for (const row of areaRows) {
    for (const spot of parse<{ lat: number; long: number; nid: number }[]>(row.parking) ?? []) {
      spots.set(spot.nid, parkingPlace(spot, copy.parking))
    }
  }
  return [...shapes, ...full, ...spots.values()]
}

function located(row: BlockRow, word: string): Located | undefined {
  const spot = parse<{ estimated: number; lat: number; long: number }>(row.geolocation)
  if (spot == null) return undefined
  const area = parse<Ref & { parent?: null | Ref }>(row.area)
  const grades = new Map<number, number>()
  let count = 0
  for (const [grade, routes] of Object.entries(parse<Record<string, number>>(row.grade_counts) ?? {})) {
    count += routes
    if (grade !== 'none') grades.set(Number(grade), routes)
  }
  return {
    // Outermost first, as `areaShapes` reads them.
    areas: area == null ? [] : [...(area.parent == null ? [] : [area.parent]), area],
    at: [spot.long, spot.lat],
    count,
    estimated: spot.estimated === 1,
    grades,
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
