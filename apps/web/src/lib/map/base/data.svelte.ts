/* eslint-disable svelte/prefer-svelte-reactivity -- these collections are rebuilt wholesale
   inside $derived (the new reference is the reactivity) and never mutated afterwards.
   Plain Map avoids per-key signal overhead; see exploreData.svelte.ts for the dev-mode cost. */
import type { AreaListItem } from '$lib/entities/guidebook/area/model/dto'
import type { Geolocation } from '$lib/entities/guidebook/attributes/geolocation/model/dto'
import type { BlockDetail } from '$lib/entities/guidebook/block/model/dto'
import type { Bounds } from '@grnyte/shared/map/camera'
import { blockZooms, CROWDED_SECTOR_ZOOMS, SECTOR_ZOOMS, type Zooms } from '@grnyte/shared/map/markers/fade'
import { hullOf, hullPad, type LonLat } from '@grnyte/shared/map/markers/hull'
import { roomZooms } from '@grnyte/shared/map/markers/room'
import { areaShapes, crowdedTops } from '@grnyte/shared/map/markers/shapes'
import type { Coords } from './map'
import type { BlocksMapProps } from './types'

/** The box around the blocks that carry a pin, null when none does. */
export const blockBounds = (blocks: { geolocation: Coords | null | undefined }[]): Bounds | null => {
  const coords = blocks.map((block) => block.geolocation).filter((location) => location != null)
  if (coords.length === 0) return null
  const lats = coords.map((location) => location.lat)
  const lngs = coords.map((location) => location.long)
  return [Math.min(...lats), Math.min(...lngs), Math.max(...lats), Math.max(...lngs)]
}

/** One area or sector on the map: its outline, what its donut marker shows, and when it draws. */
export interface AreaShape {
  area: AreaRef
  /** The middle of its blocks, always inside the outline. */
  centre: LonLat
  gradeCounts: Map<number, number>
  hull: LonLat[]
  kind: 'area' | 'sector'
  /** All its blocks sit on one spot, so its ring encloses nothing but padding. */
  lone: boolean
  routeCount: number
  zooms: Zooms
}

export interface BlockShape {
  block: BlockDetail
  /** The zoom from which it has room for its full marker; a dot until then. */
  room: number
  routeCount: number
  zooms: Zooms
}

type AreaRef = BlockDetail['areas'][0]

const lonLatOf = (block: BlockDetail): LonLat => [block.geolocation!.long, block.geolocation!.lat]

const middle = (points: LonLat[]): LonLat => [
  points.reduce((sum, [long]) => sum + long, 0) / points.length,
  points.reduce((sum, [, lat]) => sum + lat, 0) / points.length,
]

export function createMapData(props: BlocksMapProps) {
  const geoBlocks = $derived(props.blocks.filter((block) => block.geolocation != null))
  const routeCountByBlock = $derived(props.routeCountByBlock ?? new Map<number, number>())
  const gradeCountByBlock = $derived(props.gradeCountByBlock ?? new Map<number, Map<number, number>>())

  // Per-grade route counts, merged from each member block, for the donut markers.
  const mergeGradeCounts = (blocks: BlockDetail[]): Map<number, number> => {
    const merged = new Map<number, number>()
    for (const block of blocks) {
      for (const [gradeFk, count] of gradeCountByBlock.get(block.id) ?? []) {
        merged.set(gradeFk, (merged.get(gradeFk) ?? 0) + count)
      }
    }
    return merged
  }

  const areaById = $derived(new Map((props.areas ?? []).map((area) => [area.id, area])))

  // areaMapList maps fresh rows on every sync: keep the last picks while ids and names hold, or
  // an unrelated area edit rebuilds every shape.
  let lastThinned = new Map<number, AreaListItem>()
  const samePicks = (a: Map<number, AreaListItem>, b: Map<number, AreaListItem>) =>
    a.size === b.size && [...a].every(([id, area]) => b.get(id)?.id === area.id && b.get(id)?.name === area.name)

  const byRegion = $derived.by(() => {
    const regions = new Map<number, BlockDetail[]>()
    for (const block of geoBlocks) {
      const blocks = regions.get(block.regionFk)
      if (blocks == null) regions.set(block.regionFk, [block])
      else blocks.push(block)
    }
    return regions
  })

  const thinned = $derived.by(() => {
    const top = new Map([...byRegion.values()].flatMap((region) => [...crowdedTops<AreaListItem>(region, areaById)]))
    if (!samePicks(top, lastThinned)) lastThinned = top
    return lastThinned
  })

  const shapes = $derived(
    areaShapes<AreaRef, BlockDetail>(geoBlocks, thinned).map(({ area, blocks, zooms }): AreaShape => {
      const spots = blocks.map(lonLatOf)
      const kind = area.type === 'sector' ? 'sector' : 'area'
      return {
        area,
        centre: middle(spots),
        gradeCounts: mergeGradeCounts(blocks),
        hull: hullOf(spots, hullPad(kind, zooms.holdsAreas)),
        kind,
        lone: new Set(spots.map(String)).size === 1,
        routeCount: blocks.reduce((sum, block) => sum + (routeCountByBlock.get(block.id) ?? 0), 0),
        zooms,
      }
    }),
  )

  const blocks = $derived.by((): BlockShape[] =>
    [...byRegion.values()].flatMap((region) => {
      const rooms = roomZooms(
        region.map((block) => ({
          at: lonLatOf(block),
          count: routeCountByBlock.get(block.id) ?? 0,
          estimated: block.geolocation!.estimated,
          id: block.id,
        })),
      )
      return region.map((block, i) => {
        const crowded = thinned.has(block.id)
        return {
          block,
          room: rooms[i],
          routeCount: routeCountByBlock.get(block.id) ?? 0,
          zooms: blockZooms(crowded ? CROWDED_SECTOR_ZOOMS : SECTOR_ZOOMS, crowded),
        }
      })
    }),
  )

  const uniqueParkingLocations = $derived.by(() => {
    const deduplicated = new Map<number, Geolocation>()
    for (const parkingLocation of props.parkingLocations ?? []) {
      deduplicated.set(parkingLocation.id, parkingLocation)
    }
    return [...deduplicated.values()]
  })

  const uniqueLineStrings = $derived([...new Set(props.lineStrings ?? [])])

  return {
    get blocks() {
      return blocks
    },
    get geoBlocks() {
      return geoBlocks
    },
    get shapes() {
      return shapes
    },
    get uniqueLineStrings() {
      return uniqueLineStrings
    },
    get uniqueParkingLocations() {
      return uniqueParkingLocations
    },
  }
}
