import { inFullView, type Zooms } from '#map/markers/fade'
import {
  HULL_ORDER,
  MARKER_ORDER,
  MARKER_OUTLINE_WIDTH,
  MARKER_SIZE,
  SELECTED_RING_WIDTH,
  SELECTED_SCALE,
  TAP_SIZE,
  type MarkerKind,
} from '#map/markers/look'
import { BLOCK_LABEL_ZOOM } from '#map/tiers'

/** What lies under or near the finger, each list in the order it was drawn. */
export interface Hits<T extends TapTarget> {
  /** Areas and sectors whose outline holds the point. */
  hulls: T[]
  /** `distance` runs from the finger to the marker's centre, in pixels. */
  markers: { distance: number; marker: T }[]
  names: T[]
}

/** What decides when a marker shows and what a tap on it opens. */
export interface TapTarget {
  key: string
  kind: MarkerKind
  /** For a block: the zoom from which it has room for its marker. A dot until then. */
  room?: number
  zooms: Zooms
}

/** When the full marker draws, and an outline: a block without room waits for it, unless it is selected. A selected
 *  area or sector also shows further out, because the tap itself may zoom out to fit it. */
export const markerZooms = (marker: TapTarget, selected?: string): Zooms => {
  const { key, kind, room = 0, zooms } = marker
  if (key === selected && (kind === 'area' || kind === 'sector')) return { ...zooms, fullFrom: 0 }
  return room <= zooms.fullFrom || key === selected ? zooms : { fullFrom: room }
}

/** When the name draws: a block's one zoom level after its marker at the earliest, unless it is selected. */
export const labelZooms = (marker: TapTarget, selected?: string): Zooms =>
  marker.kind !== 'block' || marker.key === selected
    ? markerZooms(marker, selected)
    : { fullFrom: Math.max(BLOCK_LABEL_ZOOM, marker.room ?? 0) }

/** From the centre to the edge of what is drawn, outline or selection ring included. */
export const markerRadius = ({ key, kind }: TapTarget, selected?: string): number =>
  key === selected
    ? (MARKER_SIZE[kind] / 2) * SELECTED_SCALE + SELECTED_RING_WIDTH
    : MARKER_SIZE[kind] / 2 + MARKER_OUTLINE_WIDTH

/** The marker a tap opens: one drawn under the finger, then a name, then one that only its larger tap area reaches,
 *  then the shape around the point. Previews and shapes that have handed over take no taps. */
export function winner<T extends TapTarget>(
  { hulls, markers, names }: Hits<T>,
  zoom: number,
  selected?: string,
): T | undefined {
  const topmost = (list: T[], order = MARKER_ORDER): T | undefined => {
    const rank = ({ key, kind }: T) => (key === selected ? -1 : order.indexOf(kind))
    return [...list].reverse().sort((a, b) => rank(a) - rank(b))[0]
  }

  const isFull = (marker: T) => inFullView(zoom, markerZooms(marker, selected))
  // Dots too: they are in full view without being full markers.
  const near = markers.filter(
    ({ distance, marker }) => distance <= TAP_SIZE / 2 && (inFullView(zoom, marker.zooms) || isFull(marker)),
  )
  const full = near.filter(({ marker }) => isFull(marker))
  const under = full.filter(({ distance, marker }) => distance <= markerRadius(marker, selected))

  return (
    topmost(under.map(({ marker }) => marker)) ??
    topmost(names) ??
    // By distance, or a dot beside a marker could never be hit.
    (full.length < near.length
      ? [...near].sort((a, b) => a.distance - b.distance)[0].marker
      : topmost(full.map(({ marker }) => marker))) ??
    topmost(hulls.filter(isFull), HULL_ORDER)
  )
}
