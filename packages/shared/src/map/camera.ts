import { toMercator } from '#geo/mercator'
import { TAP_SIZE } from '#map/markers/look'
import { reveal, type Box } from '#map/reveal'

// One owner at a time, and only the owner moves the camera. The route claims it, because the route
// is known before the row it will frame has arrived.

/** A geographic extent, `[minLat, minLng, maxLat, maxLng]`. Latitude first, the opposite of
 *  OpenLayers' lng-first order. */
export type Bounds = [number, number, number, number]

export type CameraClaim = Exclude<CameraOwner, { kind: 'none' }>

/** The key makes a repeat request for the same entity a new claim. */
export type CameraOwner =
  { key: string; kind: 'entity' } | { kind: 'content' } | { kind: 'location' } | { kind: 'none' } | { kind: 'reader' }

/** `key` identifies the claim, not the owner: two reader claims are one owner, so they need different
 *  keys or the second is deduped away. */
export type MapCameraClaim = { key: string; kind: 'entity' | 'reader' }

export interface MapFocus {
  center?: [number, number] // [lat, lng]
  extent?: Bounds
  /** A floor for a point framing: at least this, keep a closer scale. Wins over `zoom`, and an
   *  extent framing ignores it, because a floor there would refuse to show the extent. */
  minZoom?: number
  padding?: [number, number, number, number] // [top, right, bottom, left] in pixels
  /** Exactly this scale, whatever the reader is looking at. */
  zoom?: number
}

export const claimKey = (claim: null | undefined | { key: string; kind: string }): string | undefined =>
  claim == null ? undefined : `${claim.kind}:${claim.key}`

export function canMove(owner: CameraOwner, claim: CameraClaim): boolean {
  if (claim.kind === 'entity') return owner.kind === 'entity' && owner.key === claim.key
  if (claim.kind === 'content') return owner.kind === 'none'
  return owner.kind === claim.kind
}

export function nextOwner(current: CameraOwner, claim: CameraClaim): CameraOwner {
  if (claim.kind === 'content' && current.kind !== 'none') return current
  return claim
}

/** A claim carries a key. Ownership does not, because there is only one reader. */
const toOwnerClaim = (claim: MapCameraClaim): CameraClaim =>
  claim.kind === 'entity' ? { key: claim.key, kind: 'entity' } : { kind: 'reader' }

/** The part of a map view this module moves: EPSG:3857 metres, and zooms counted on 256 px tiles.
 *  OpenLayers' `View` matches it; a MapLibre adapter converts, and its zoom is one lower. */
export interface CameraView {
  // `done` is required and takes the completion flag, so a real `View` matches this type.
  animate(options: { center?: number[]; duration?: number; zoom?: number }, done: (complete: boolean) => void): void
  fit(
    extent: number[],
    options?: { callback?: (complete: boolean) => void; duration?: number; maxZoom?: number; padding?: number[] },
  ): void
  getCenter(): number[] | undefined
  /** Metres per pixel. */
  getResolution(): number | undefined
  getZoom(): number | undefined
}

/** Latitude first. This module projects, so no caller flips a pair. */
export type LatLng = [number, number]
/** Already in the view's projection, `[x, y]` in EPSG:3857 metres. */
export type ViewPoint = number[]

const project = ([lat, long]: LatLng): ViewPoint => toMercator([long, lat])

/** The scale a point framing lands on. `minZoom` is a floor, so a reader already looking more closely
 *  keeps their scale. Read from the view at the moment of the move, never from a snapshot. */
const targetZoom = (view: CameraView, focus: MapFocus, fallback: number): number =>
  focus.minZoom == null ? (focus.zoom ?? fallback) : Math.max(view.getZoom() ?? 0, focus.minZoom)

/** Above this the fit stops zooming in, so a lone block does not land at street level. */
const CONTENT_MAX_ZOOM = 15
/** A point further than this from the median is an outlier, not part of the region. */
const OUTLIER_METRES = 200_000

/** The extent to frame, without outliers. The median is always kept, so the result is never empty. */
export function contentExtent(coords: LatLng[]): [number, number, number, number] | null {
  if (coords.length === 0) return null
  const points = coords.map(project)
  const sorted = [...points].sort((a, b) => Math.sqrt(a[0] ** 2 + a[1] ** 2) - Math.sqrt(b[0] ** 2 + b[1] ** 2))
  const median = sorted[Math.floor(sorted.length / 2)]
  const kept = points.filter((p) => Math.sqrt((p[0] - median[0]) ** 2 + (p[1] - median[1]) ** 2) < OUTLIER_METRES)
  const xs = kept.map((p) => p[0])
  const ys = kept.map((p) => p[1])
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
}

/**
 * Owns who may move the explore camera, and every move. The component sends events and reads the
 * getters. It never touches the view.
 *
 * @param fallbackZoom the zoom for a focus that carries none, and the floor for a locate press.
 * @param onOwnerChange told every new owner, so a UI framework can react to one.
 */
export function createCamera(fallbackZoom: number, onOwnerChange?: (owner: CameraOwner) => void) {
  let owner: CameraOwner = { kind: 'none' }

  // Whether anything has framed this camera yet. Separates "nothing has happened" from "the reader
  // has a view worth keeping".
  let hasFramed = false
  // Set when locate is pressed before any fix exists, so the zoom floor lands on the fix that follows.
  let pendingZoomFloor = false
  // Non-zero while this module moves the camera, so its own animation cannot spend the zoom floor.
  // A count, because the fits are animated and overlap.
  let framing = 0
  // The last focus and claim applied, so equal-valued recomputations are skipped.
  let lastFocusKey: string | undefined
  let lastClaimKey: string | undefined

  const setOwner = (next: CameraOwner) => {
    owner = next
    onOwnerChange?.(next)
  }

  const beginMove = () => {
    hasFramed = true
    framing++
    let released = false
    // Guard against a double release. A negative count would ungate the floor for good.
    return () => {
      if (released) return
      released = true
      framing--
    }
  }

  return {
    /** Frame what the route asked for, if its claim still holds the camera. Returns whether it moved. */
    applyFocus(view: CameraView, focus: MapFocus, claim: MapCameraClaim | null | undefined): boolean {
      // Move only when the target changed, because the parent rebuilds `focus` on every data change.
      // Padding is excluded, because it tracks sheet coverage.
      const key = JSON.stringify({ c: focus.center, e: focus.extent, m: focus.minZoom, z: focus.zoom })
      if (key === lastFocusKey) return false
      // Without a claim, `focus` alone drives the view (pickers, static previews).
      if (claim != null && !canMove(owner, toOwnerClaim(claim))) return false
      lastFocusKey = key
      const done = beginMove()

      if (focus.extent != null) {
        // `[minLat, minLng, maxLat, maxLng]` in, `[minX, minY, maxX, maxY]` out.
        const [minX, minY] = project([focus.extent[0], focus.extent[1]])
        const [maxX, maxY] = project([focus.extent[2], focus.extent[3]])
        view.fit([minX, minY, maxX, maxY], {
          callback: done,
          duration: 300,
          maxZoom: focus.zoom ?? fallbackZoom,
          padding: focus.padding ?? [50, 50, 50, 50],
        })
        return true
      }
      if (focus.center != null) {
        const zoom = targetZoom(view, focus, fallbackZoom)
        const [x, y] = project(focus.center)
        if (focus.padding != null) {
          view.fit([x, y, x, y], {
            callback: done,
            duration: 300,
            maxZoom: zoom,
            padding: focus.padding,
          })
        } else {
          view.animate({ center: [x, y], duration: 300, zoom }, done)
        }
        return true
      }
      // Nothing to frame, so release the count instead of leaking it.
      done()
      return false
    },
    /** Take ownership for the route's entity, or for the reader's own remembered view. */
    claim(next: MapCameraClaim | null | undefined): void {
      if (next == null) {
        // Null means the route carries no entity. Ownership is not released.
        lastClaimKey = undefined
        return
      }
      const key = claimKey(next)
      if (key === lastClaimKey) return
      lastClaimKey = key
      // A floor armed by a fixless press belongs to that press. Anything else taking the camera
      // drops it, or an unrelated fix pulls a deliberate zoom-out back in.
      pendingZoomFloor = false
      // A fresh claim re-frames an unchanged focus, which is how "show on map" works.
      lastFocusKey = undefined
      setOwner(nextOwner(owner, toOwnerClaim(next)))
    },
    /** The default framing, while nothing owns the camera. Returns whether it moved. */
    fitContent(view: CameraView, points: LatLng[]): boolean {
      // Before anything has framed, no owner blocks the first paint. A pan over an empty view is
      // not worth keeping, and a claim can still fail to frame.
      if (hasFramed && !canMove(owner, { kind: 'content' })) return false
      const extent = contentExtent(points)
      if (extent == null) return false
      // Claims only an unowned camera. Under a pending locate this is a provisional paint, and
      // claiming would stop the fix that press asked for.
      if (owner.kind === 'none') setOwner(nextOwner(owner, { kind: 'content' }))
      // Release through the callback only. OpenLayers defers it by a timeout, so a second release
      // here would free the count too early once this fit has a duration.
      view.fit(extent, { callback: beginMove(), maxZoom: CONTENT_MAX_ZOOM })
      return true
    },
    /** Tracking stopped or errored. */
    followEnded(): void {
      if (owner.kind !== 'location') return
      pendingZoomFloor = false
      // Handed to the reader once there is a view worth keeping. Before that, release to nobody, or
      // the map stays on its default view for the session.
      setOwner(hasFramed ? { kind: 'reader' } : { kind: 'none' })
    },

    /** A fix from the device. Follows only while location owns the camera. Returns whether it moved. */
    followFix(view: CameraView, position: ViewPoint): boolean {
      if (!canMove(owner, { kind: 'location' })) return false
      const floored = pendingZoomFloor
      pendingZoomFloor = false
      const done = beginMove()
      view.animate(
        floored
          ? { center: position, duration: 200, zoom: targetZoom(view, { minZoom: fallbackZoom }, fallbackZoom) }
          : { center: position, duration: 200 },
        done,
      )
      return true
    },

    get isFollowingLocation() {
      return owner.kind === 'location'
    },

    /** True while a fit or animation we started is still running. */
    get isFraming() {
      return framing > 0
    },

    /** The locate control. `position` is the fix already in hand, or null if none has arrived. */
    locatePressed(view: CameraView, position: null | ViewPoint): void {
      setOwner(nextOwner(owner, { kind: 'location' }))
      if (position == null) {
        // No fix yet, so the floor rides on the first one rather than being lost.
        pendingZoomFloor = true
        return
      }
      // A floor, never a reduction. A reader already looking closely keeps their scale.
      const done = beginMove()
      view.animate(
        { center: position, duration: 200, zoom: targetZoom(view, { minZoom: fallbackZoom }, fallbackZoom) },
        done,
      )
    },

    get owner() {
      return owner
    },

    /** A deliberate pan, pinch, wheel, double-click or arrow key: the reader takes the camera. */
    readerMoved(): void {
      pendingZoomFloor = false
      if (owner.kind === 'reader') return
      setOwner(nextOwner(owner, { kind: 'reader' }))
    },

    /** Any resolution change. Only a scale the reader chose spends the floor, so the test is whether
     *  this module is moving. OpenLayers sets no hint for wheel, keyboard or double-click zoom. */
    resolutionChanged(): void {
      if (framing === 0) pendingZoomFloor = false
    },

    /** The least move that shows a tapped marker's box inside `uncovered`, in pixels around the map's `middle`.
     *  `boxAt` gives the box as it draws that many levels further out, `outlineAt` the part it may zoom out for.
     *  The tap takes the camera even when nothing has to move. Returns whether it moved. */
    reveal(
      view: CameraView,
      boxAt: (out: number) => Box,
      uncovered: Box,
      middle: [number, number],
      outlineAt?: (out: number) => Box,
    ): boolean {
      pendingZoomFloor = false
      setOwner(nextOwner(owner, { kind: 'reader' }))
      const center = view.getCenter()
      const resolution = view.getResolution()
      const zoom = view.getZoom()
      if (center == null || resolution == null || zoom == null) return false

      const { out, shift } = leastMove(boxAt, uncovered, middle, outlineAt)
      if (out === 0 && shift[0] === 0 && shift[1] === 0) return false
      const metres = resolution * 2 ** out
      view.animate(
        { center: [center[0] - shift[0] * metres, center[1] + shift[1] * metres], duration: 300, zoom: zoom - out },
        beginMove(),
      )
      return true
    },

    /** The +/- buttons. Spends the floor but keeps a location follow. Not counted as a framing,
     *  because the press frames nothing. */
    zoomBy(view: CameraView, delta: number): void {
      pendingZoomFloor = false
      const zoom = view.getZoom()
      if (zoom == null) return
      view.animate({ duration: 200, zoom: zoom + delta }, () => {})
    },
  }
}

/** The least move that shows `boxAt` inside the free part of a map: `out` in whole levels, or a web view would snap to
 *  one on the next touch; `shift` in pixels after it. It zooms out only for `outlineAt`. */
export function leastMove(
  boxAt: (out: number) => Box,
  [left, top, right, bottom]: Box,
  middle: [number, number],
  outlineAt?: (out: number) => Box,
): { out: number; shift: [number, number] } {
  // Never empty, or the numbers below would be infinite.
  const free: Box = [left, top, Math.max(right, left + 1), Math.max(bottom, top + 1)]
  const excess = (box: Box) =>
    Math.max(0, box[2] - box[0] - (free[2] - free[0])) + Math.max(0, box[3] - box[1] - (free[3] - free[1]))
  let out = 0
  // On a phone held sideways hardly anything stays free, and fitting an outline there would show half a country.
  if (outlineAt != null && Math.min(right - left, bottom - top) >= TAP_SIZE) {
    // Its padding keeps its size, so further out may help less, or not at all.
    while (excess(outlineAt(out + 1)) < excess(outlineAt(out))) out++
  }
  return { out, shift: reveal(clip(boxAt(out), free), free, middle).shift }
}

/** What of a marker and its name to show where the free part is too small for both: the marker, on top and in the middle. */
function clip([left, top, right, bottom]: Box, free: Box): Box {
  const middle = (left + right) / 2
  const half = Math.min(right - left, free[2] - free[0]) / 2
  return [middle - half, top, middle + half, Math.min(bottom, top + free[3] - free[1])]
}
