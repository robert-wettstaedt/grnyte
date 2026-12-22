import { holds, type LonLat } from '@grnyte/shared/map/markers/hull'
import { TAP_SIZE } from '@grnyte/shared/map/markers/look'
import { winner, type Hits } from '@grnyte/shared/map/markers/tap'
import type { Place } from '../places/places'
import { pointAt } from './names'

export interface Tap {
  finger: LonLat
  /** The keys of the names MapLibre drew under the finger: only it knows which names a collision hid. */
  names: string[]
  selected?: string
  /** As the shared rules count it. */
  zoom: number
}

/** What a tap could mean, from the places alone: the map is north up and flat, so their places on screen follow from
 *  the zoom. `places` are in the order they are drawn. */
function hitsAt(places: Place[], { finger, names, zoom }: Tap): Hits<Place> {
  const [x, y] = pointAt(finger, zoom)
  const hits: Hits<Place> = { hulls: [], markers: [], names: places.filter(({ key }) => names.includes(key)) }
  for (const place of places) {
    const [px, py] = pointAt(place.at, zoom)
    const distance = Math.hypot(px - x, py - y)
    if (distance <= TAP_SIZE / 2) hits.markers.push({ distance, marker: place })
    if (place.hull != null && holds(place.hull, finger)) hits.hulls.push(place)
  }
  return hits
}

/** The place a tap opens, by the order of `map/markers`: marker, name, a marker's tap area, outline. */
export const tappedPlace = (places: Place[], tap: Tap): Place | undefined =>
  winner(hitsAt(places, tap), tap.zoom, tap.selected)
