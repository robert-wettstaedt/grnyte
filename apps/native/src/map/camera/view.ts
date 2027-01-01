import { fromMercator, resolutionAt, toMercator } from '@grnyte/shared/geo/mercator'
import type { CameraView, MapFocus } from '@grnyte/shared/map/camera'
import type { LonLatBounds } from '@grnyte/shared/map/layers/stored'
import type { LonLat } from '@grnyte/shared/map/markers/hull'
import { TAP_SIZE } from '@grnyte/shared/map/markers/look'
import { toNative, toShared } from '../markers/layout/bands'

/** What a map tells of its camera. */
export interface MapHandle {
  /** Where it looks now. Absent before its first frame. */
  view: () => MapView | undefined
}

/** Where a map looks. */
export type MapView = Required<Pick<MapFocus, 'center' | 'zoom'>>

/** Points of each edge that something covers. */
export type Padding = [top: number, right: number, bottom: number, left: number]

export interface Sight {
  /** With a margin for a hand that moves it, in degrees: west, south, east, north. Absent while nobody knows. */
  box?: LonLatBounds
  zoom?: number
}

/** A move for MapLibre, in its own zoom. */
export interface Stop {
  center: LonLat
  duration: number
  zoom: number
}

/** MapLibre shows nothing further out than its zoom 0. */
const MIN_ZOOM = toShared(0)

/** Points around the map's edges that still count as in sight. */
const SIGHT_MARGIN = 100

/** The length a box is fitted into. Where next to nothing stays free, on a phone held sideways, it is the whole side:
 *  fitted into the rest, an area would show half a country. */
const side = (length: number, taken: number) => Math.max(1, length - taken < TAP_SIZE ? length : length - taken)

/** The shared camera rules' view of a MapLibre map. They ask for the centre and zoom at once and MapLibre answers
 *  later, so this holds the last view, and computes every move itself. Before the map is there a move only sets
 *  `first`, so the map starts framed. Zooms are the shared rules', but for a `Stop` and what the map reports. */
export function createView({ maxZoom, move }: { maxZoom: number; move: (stop: Stop) => void }) {
  let now: undefined | { center: number[]; zoom: number }
  let size: [width: number, height: number] = [0, 0]
  let covered: Padding = [0, 0, 0, 0]
  let endMove: (() => void) | undefined

  const go = (center: number[], zoom: number, duration: number, done?: (complete: boolean) => void) => {
    endMove?.()
    now = { center, zoom: Math.min(maxZoom, Math.max(MIN_ZOOM, zoom)) }
    move({ center: fromMercator([center[0], center[1]]), duration, zoom: toNative(now.zoom) })
    // MapLibre's promise settles when a move starts, so its end is timed.
    const timer = setTimeout(() => endMove?.(), duration)
    endMove = () => {
      clearTimeout(timer)
      endMove = undefined
      done?.(true)
    }
  }

  /** Not during a move of its own: what is held then is where it ends. */
  const boxNow = (): LonLatBounds | undefined => {
    if (now == null || endMove != null || size[0] === 0) return undefined
    const [x, y] = now.center
    const perPoint = resolutionAt(now.zoom)
    const [across, down] = size.map((length) => (length / 2 + SIGHT_MARGIN) * perPoint)
    return [...fromMercator([x - across, y - down]), ...fromMercator([x + across, y + down])]
  }

  return {
    animate({ center, duration = 0, zoom }, done) {
      const [to, at] = [center ?? now?.center, zoom ?? now?.zoom]
      if (to == null || at == null) return done?.(false)
      go(to, at, duration, done)
    },
    /** Where the map starts, once something has framed it. */
    first: () => now && { center: fromMercator([now.center[0], now.center[1]]), zoom: toNative(now.zoom) },
    fit([minX, minY, maxX, maxY], { callback, duration = 0, maxZoom: most = maxZoom, padding = covered } = {}) {
      const [top, right, bottom, left] = padding
      const free = [side(size[0], left + right), side(size[1], top + bottom)]
      const metres = Math.max((maxX - minX) / free[0], (maxY - minY) / free[1])
      const zoom = Math.max(MIN_ZOOM, Math.min(most, maxZoom, Math.log2(resolutionAt(0) / metres)))
      const perPoint = resolutionAt(zoom)
      const centre = [
        (minX + maxX) / 2 - ((left - right) / 2) * perPoint,
        (minY + maxY) / 2 + ((top - bottom) / 2) * perPoint,
      ]
      go(centre, zoom, duration, callback)
    },
    getCenter: () => now?.center,
    getResolution: () => now && resolutionAt(now.zoom),
    getZoom: () => now?.zoom,
    /** The map's size, and what covers its edges while nothing is open. */
    resize(next: [width: number, height: number], padding: Padding) {
      size = next
      covered = padding
    },
    /** What the map reports. On the way of a move only a hand counts: the held view is where that move ends. */
    seen({ byHand, center, zoom }: { byHand: boolean; center: LonLat; zoom: number }) {
      if (endMove != null && !byHand) return
      endMove?.()
      now = { center: toMercator(center), zoom: toShared(zoom) }
    },
    sight: (): Sight => ({ box: boxNow(), zoom: now?.zoom }),
  } satisfies CameraView & Record<string, unknown>
}
