import type { Geolocation } from '$lib/entities/guidebook/attributes/geolocation/model/dto'
import type { MapEntity } from '$lib/map/base/types'
import type { MapCameraClaim, MapFocus } from '@grnyte/shared/map/camera'
import { ENTITY_FOCUS_ZOOM } from '@grnyte/shared/map/tiers'

/** A tap on the map, and the URL it was last seen under. */
export interface MapTap {
  entity: MapEntity
  id: number
  param?: string
  request: number
}

/** What the open route shows, read against the last tap on the map. */
export interface OpenOnMap {
  entity: MapEntity | null
  /** The row's nid, `NaN` while a device row is still being looked up. */
  id: number
  param: string | undefined
  /** "Show on map" presses so far. */
  request: number
}

/** Enough of a block to frame it and to know its areas. */
export interface TargetBlock {
  areas: { id: number }[]
  geolocation?: null | { lat: number; long: number }
  id: number
}

export interface TargetInput {
  blocks: TargetBlock[]
  /** The id in the route, already parsed. */
  id: number
  padding: [number, number, number, number]
  parkingLocations: Geolocation[]
  routeId: string
  /** Folded into the claim key, so pressing Show again is a fresh claim. */
  showOnMapRequest: number
}

/** What going back does to the camera: a detail lies over the map, so closing one leaves the map where it is. */
export function backTo(type: string, from: null | string | undefined): 'keep' | 'restore' | null {
  if (type !== 'popstate') return null
  return from?.includes('/(map)/') && entityOf(from) != null ? 'keep' : 'restore'
}

/**
 * What the open route wants of the camera. One triage, so the claim and the framing cannot disagree
 * about which entity is open. The claim is returned even with nothing to frame yet, because the row
 * can arrive seconds later.
 */
export function cameraTarget(input: TargetInput): null | { claim: MapCameraClaim; focus: MapFocus | null } {
  const entity = entityOf(input.routeId)
  if (entity == null || !Number.isFinite(input.id)) return null
  const claim: MapCameraClaim = { key: `${entity}/${input.id}#${input.showOnMapRequest}`, kind: 'entity' }
  return { claim, focus: framing(entity, input) }
}

/** Exhaustive on purpose. A new detail route returns null until it is added here, so it claims
 *  nothing instead of claiming under a real area's key. */
export function entityOf(routeId: string): MapEntity | null {
  if (routeId.includes('parking/')) return 'parking'
  if (routeId.includes('blocks/')) return 'blocks'
  if (routeId.includes('areas/')) return 'areas'
  return null
}

/** The tap, while what it opened is still open: the map moved for it already, so the route must not frame it.
 *  A row can change its id as it uploads, but never its id and its URL at once. */
export function followTap(tap: MapTap, { entity, id, param, request }: OpenOnMap): MapTap | null {
  if (entity !== tap.entity || request !== tap.request) return null
  if (Number.isNaN(id)) return tap
  return id === tap.id || (param != null && param === tap.param) ? { entity, id, param, request } : null
}

/** The open entity, as the map's selection props. */
export function selectedMarker(
  routeId: string,
  id: number,
): { selectedAreaId?: number; selectedBlockId?: number; selectedParkingId?: number } {
  const entity = Number.isFinite(id) ? entityOf(routeId) : null
  if (entity === 'areas') return { selectedAreaId: id }
  if (entity === 'blocks') return { selectedBlockId: id }
  if (entity === 'parking') return { selectedParkingId: id }
  return {}
}

function framing(entity: MapEntity, { blocks, id, padding, parkingLocations }: TargetInput): MapFocus | null {
  if (entity === 'parking') {
    const parking = parkingLocations.find((location) => location.id === id)
    return parking == null ? null : { center: [parking.lat, parking.long], minZoom: ENTITY_FOCUS_ZOOM, padding }
  }

  if (entity === 'blocks') {
    const block = blocks.find((candidate) => candidate.id === id)
    return block?.geolocation == null
      ? null
      : { center: [block.geolocation.lat, block.geolocation.long], minZoom: ENTITY_FOCUS_ZOOM, padding }
  }

  // An area is framed by the blocks under it, anywhere in its subtree.
  const geoBlocks = blocks.filter((block) => block.geolocation != null && block.areas.some((area) => area.id === id))
  if (geoBlocks.length === 0) return null
  const lats = geoBlocks.map((block) => block.geolocation!.lat)
  const lngs = geoBlocks.map((block) => block.geolocation!.long)
  return { extent: [Math.min(...lats), Math.min(...lngs), Math.max(...lats), Math.max(...lngs)], padding }
}
