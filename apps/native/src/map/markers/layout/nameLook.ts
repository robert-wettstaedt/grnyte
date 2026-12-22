import { MAP_THEMES, SHADOW_WIDTH } from '@grnyte/shared/map/markers/look'
import { nameWidth } from '../images/images'
import type { Place } from '../places/places'
import { NAME_SIZE, type Scheme } from './features'
import type { NameLook } from './names'

/** Between a marker's edge and its name: the halo, and MapLibre's own two points around each of the two. */
const NAME_GAP = 3
export const HALO_WIDTH = 1.5
/** MapLibre pulls a name above or below a point this much of its size back towards it. */
export const LEAD = 7 / 24

const widths = new Map<string, number>()

export const widthOf = (place: Place): number => {
  const key = `${NAME_SIZE[place.kind]}:${place.name}`
  let width = widths.get(key)
  if (width == null) widths.set(key, (width = nameWidth(place.name, NAME_SIZE[place.kind])))
  return width
}

/** A marker's shadow is part of its image, and MapLibre keeps names off the whole image. */
export const nameLook = (scheme: Scheme): NameLook => ({
  gap: NAME_GAP + HALO_WIDTH + (MAP_THEMES[scheme].shadow == null ? 0 : SHADOW_WIDTH),
  widthOf,
})
