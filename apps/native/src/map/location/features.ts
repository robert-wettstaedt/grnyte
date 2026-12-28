import { resolutionAt } from '@grnyte/shared/geo/mercator'
import type { LonLat } from '@grnyte/shared/map/markers/hull'

/** Where the reader is. */
export interface Position {
  /** The radius the fix is uncertain by, in metres. */
  accuracy?: number
  /** Only an approximate location is allowed: no dot and no cone. */
  approximate: boolean
  at: LonLat
  /** Where the top of the screen points, in degrees from north. */
  heading?: number
  /** No position came for a while: drawn grey, without a cone. */
  stale?: boolean
}

/** Milliseconds without a position after which the last one counts as old. Android reports one every two seconds. */
const STALE = 20_000

export const isStale = (seen: number, now: number) => now - seen > STALE

/** Milliseconds after which a position says nothing about where the reader is now. */
export const OLD = 600_000

export const isOld = (taken: number, now: number) => now - taken > OLD

/** Whether the map shows a position as old. Not an approximate one: Android hands those out once in ten minutes. */
export const looksStale = ({ approximate, stale }: Position) => stale === true && !approximate

const EARTH_RADIUS = 6378137
const STEPS = 64

/** What the position's layers draw: the uncertainty as an area, a map circle that wide would be cut at its tile's
 *  edge, and the point with what the dot and the cone need. */
export function positionFeatures(position: Position | undefined): GeoJSON.FeatureCollection {
  if (position == null) return { features: [], type: 'FeatureCollection' }
  const { accuracy = 0, approximate, at, heading } = position
  const stale = looksStale(position)
  const circle: GeoJSON.Feature[] =
    accuracy > 0
      ? [
          {
            geometry: { coordinates: [ringAround(at, accuracy)], type: 'Polygon' },
            properties: { part: 'circle', stale },
            type: 'Feature',
          },
        ]
      : []
  const point: GeoJSON.Feature = {
    geometry: { coordinates: at, type: 'Point' },
    properties: { approximate, part: 'point', stale, ...(heading != null && !stale && { heading }) },
    type: 'Feature',
  }
  return { features: [...circle, point], type: 'FeatureCollection' }
}

/** Points a circle needs to be told from a marker. */
const ROOM = 100

/** The closest zoom at which the whole circle of an approximate position fits into `points` of the screen, with some
 *  air. None for an exact one, which has its dot, nor for less room than a circle needs: a turning phone reports that
 *  for a moment. */
export const circleZoom = (position: Position | undefined, points: number) =>
  position?.approximate && position.accuracy && points >= ROOM
    ? Math.log2((resolutionAt(0) * points * Math.cos((position.at[1] * Math.PI) / 180)) / (2.4 * position.accuracy))
    : undefined

/** A closed ring `metres` around a point, starting north and going clockwise. Flat near the point, which holds for
 *  the few kilometres a fix can be off by. */
export function ringAround([long, lat]: LonLat, metres: number): LonLat[] {
  const north = (metres / EARTH_RADIUS) * (180 / Math.PI)
  const east = north / Math.cos((lat * Math.PI) / 180)
  return Array.from({ length: STEPS + 1 }, (_, step) => {
    const angle = (2 * Math.PI * (step % STEPS)) / STEPS
    return [long + east * Math.sin(angle), lat + north * Math.cos(angle)]
  })
}
