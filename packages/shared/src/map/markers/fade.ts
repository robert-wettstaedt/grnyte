import { BLOCK_ZOOM, LATE_SECTOR_ZOOM, SECTOR_ZOOM } from '#map/tiers'

/** When a shape is drawn: in full from `fullFrom`, until its children take over at `handover` (none for blocks and
 *  parking), and as a faint preview from `previewFrom` until it is in full view (none at the top). */
export interface Zooms {
  fullFrom: number
  handover?: number
  /** Other areas lie inside it, so its outline stays clear of theirs. */
  holdsAreas?: boolean
  previewFrom?: number
}

export const AREA_ZOOMS: Zooms = { fullFrom: 0, handover: SECTOR_ZOOM }
/** A crowded region's top level, over its usual areas. */
export const CROWDED_TOP_ZOOMS: Zooms = { ...AREA_ZOOMS, holdsAreas: true }
/** A crowded region's top level that is also its usual area, because its chain is too short to differ. */
export const CROWDED_TOP_AND_USUAL_ZOOMS: Zooms = { fullFrom: 0, handover: LATE_SECTOR_ZOOM }
/** The same over some blocks, and over the usual areas of others. */
export const CROWDED_MIXED_ZOOMS: Zooms = { ...CROWDED_TOP_AND_USUAL_ZOOMS, holdsAreas: true }
export const CROWDED_USUAL_ZOOMS: Zooms = { fullFrom: SECTOR_ZOOM, handover: LATE_SECTOR_ZOOM, previewFrom: 0 }
export const SECTOR_ZOOMS: Zooms = { fullFrom: SECTOR_ZOOM, handover: BLOCK_ZOOM, previewFrom: 0 }
export const CROWDED_SECTOR_ZOOMS: Zooms = {
  fullFrom: LATE_SECTOR_ZOOM,
  handover: BLOCK_ZOOM,
  previewFrom: SECTOR_ZOOM,
}
/** A sector with no area above it is its own far view. */
export const ROOT_SECTOR_ZOOMS: Zooms = { fullFrom: 0, handover: BLOCK_ZOOM }
export const PARKING_ZOOMS: Zooms = { fullFrom: BLOCK_ZOOM }

/** A block previews while its sector is in full view, but never below sector zoom (late sector zoom if crowded). */
export const blockZooms = (sector: Zooms, crowded: boolean): Zooms => ({
  fullFrom: BLOCK_ZOOM,
  previewFrom: Math.max(sector.fullFrom, crowded ? LATE_SECTOR_ZOOM : SECTOR_ZOOM),
})

/** A block's zooms under its sector, in a crowded region or not. */
export const sectorBlockZooms = (crowded: boolean): Zooms =>
  blockZooms(crowded ? CROWDED_SECTOR_ZOOMS : SECTOR_ZOOMS, crowded)

/** Zoom levels a tier change takes. It ends at the handover: a web view rests on whole zooms, so it must be done there. */
export const SWAP_ZOOMS = 0.25

export type FadedElement = 'label' | 'marker' | 'outline' | 'preview' | 'tint'

/** 1 from `start` on, 0 before the swap that ends there; always 1 at the top. */
const from = (start: number, zoom: number) =>
  start <= 0 ? 1 : Math.min(1, Math.max(0, (zoom - start) / SWAP_ZOOMS + 1))

/** Opacity, 0 to 1, of one drawn element of a shape at `zoom`. */
export function fade(element: FadedElement, zoom: number, zooms: Zooms): number {
  const full = from(zooms.fullFrom, zoom)
  switch (element) {
    case 'outline':
    case 'label':
      return full
    case 'tint':
    case 'marker':
      return zooms.handover == null ? full : full * (1 - from(zooms.handover, zoom))
    case 'preview':
      return zooms.previewFrom == null ? 0 : from(zooms.previewFrom, zoom) * (1 - full)
  }
}

/** The last zoom level of an area or sector before its children take over, where its name shows whatever it covers. */
export const showsName = (zoom: number, { fullFrom, handover }: Zooms): boolean =>
  handover != null && zoom < handover && zoom >= Math.max(fullFrom, handover - 1)

/** The same number for two zooms that draw every marker and name alike, with fades in tenths. A swap ends at a whole
 *  zoom and, once blocks show, at a half one too, because `roomZooms` steps by halves. */
export function fadeStep(zoom: number): number {
  const every = zoom < BLOCK_ZOOM ? 1 : 0.5
  const next = (Math.floor(zoom / every) + 1) * every
  return next - every * (1 - Math.round(from(next, zoom) * 10) / 10)
}

/** The whole zoom that names are laid out for. It steps where `fadeStep` does: nothing is drawn again between that and
 *  the zoom the map comes to rest on. */
export const nameZoom = (zoom: number): number => Math.floor(fadeStep(zoom))

/** Whether a shape takes taps; a parent passes them to its children halfway through the swap. */
export const inFullView = (zoom: number, { fullFrom, handover }: Zooms) =>
  from(fullFrom, zoom) >= 0.5 && (handover == null || from(handover, zoom) < 0.5)
