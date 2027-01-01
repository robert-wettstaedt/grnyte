import type { LonLatBounds } from '@grnyte/shared/map/layers/stored'
import { fade } from '@grnyte/shared/map/markers/fade'
import { markerZooms } from '@grnyte/shared/map/markers/tap'
import { dotZooms, hullBand, imageOf, type Scheme } from '../layout/features'
import type { Place } from '../places/places'
import { isSeen } from '../places/seen'

export interface Changes {
  /** The places whose outline is new to the map or has another shape, at this zoom or not. */
  came: ReadonlySet<string>
  /** The markers to fade in, by key: the image each shows. */
  fresh: ReadonlyMap<string, string>
  gone: Gone[]
  /** The places as they were whose outline is no longer on the map. */
  left: Place[]
}

/** A marker that is no longer on the map, as it was drawn. */
export interface Gone {
  at: Place['at']
  image: string
  key: string
}

export const NO_CHANGES: Changes = { came: new Set(), fresh: new Map(), gone: [], left: [] }

/** What comes and goes in `box` at `zoom` between two sets of places. A marker with another count does both: its old
 *  picture fades under the new one. What lies outside changes at once. */
export function changesOf(before: Place[], after: Place[], scheme: Scheme, zoom: number, box?: LonLatBounds): Changes {
  const inView = (place: Place) => isSeen(place, box)
  const old = drawnAt(before.filter(inView), scheme, zoom)
  const now = drawnAt(after.filter(inView), scheme, zoom)
  const [known, kept] = [before, after].map((places) => new Map(places.map((place) => [place.key, place])))
  return {
    came: new Set(
      after.filter((place) => !sameOutline(place, known.get(place.key)) && inView(place)).map(({ key }) => key),
    ),
    fresh: new Map(
      [...now].filter(([key, { image }]) => old.get(key)?.image !== image).map(([key, { image }]) => [key, image]),
    ),
    gone: [...old.values()].filter(({ image, key }) => now.get(key)?.image !== image),
    left: before.filter((place) => !sameOutline(place, kept.get(place.key)) && inView(place)),
  }
}

/** Of the same shape, shown at the same zooms. Blocks and parking spots have none, which never changes. */
const sameOutline = (place: Place, other?: Place) =>
  place.hull == null
    ? other?.hull == null
    : other != null &&
      hullBand(place) === hullBand(other) &&
      (place.hull === other.hull || JSON.stringify(place.hull) === JSON.stringify(other.hull))

function drawnAt(places: Place[], scheme: Scheme, zoom: number): Map<string, Gone> {
  const drawn = new Map<string, Gone>()
  for (const place of places) {
    const dot = dotZooms(place)
    const image = shows(markerZooms(place), zoom)
      ? imageOf(place, scheme)
      : dot != null && shows(dot, zoom)
        ? `dot-${scheme}`
        : undefined
    if (image != null) drawn.set(place.key, { at: place.at, image, key: place.key })
  }
  return drawn
}

const shows = (zooms: Parameters<typeof fade>[2], zoom: number) => fade('marker', zoom, zooms) > 0.5
