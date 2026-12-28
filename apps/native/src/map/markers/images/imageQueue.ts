import { fade } from '@grnyte/shared/map/markers/fade'
import { markerZooms } from '@grnyte/shared/map/markers/tap'
import { imageOf, type Scheme } from '../layout/features'
import type { Place } from '../places/places'

/** One marker image to draw, with a place that shows it. */
export interface Picture {
  name: string
  place: Place
  /** Its marker shows at the zoom asked for. */
  shown: boolean
}

/** The next group for the map, those that show now first: all that are `ready` (drawn by an earlier map), else a few to
 *  draw. Android takes seconds to read a region's images, and over a hundred new ones in one frame froze a pinch. */
export function nextPictures(
  wanted: Picture[],
  sent: ReadonlySet<string>,
  size: number,
  ready: { has: (name: string) => boolean } = NONE,
): Picture[] {
  const waiting = wanted.filter(({ name }) => !sent.has(name))
  const showing = waiting.filter(({ shown }) => shown)
  const known = (showing.length > 0 ? showing : waiting).filter(({ name }) => ready.has(name))
  return known.length > 0 ? known : waiting.slice(0, size)
}

/** Whether to hand the drawn `batch` to the map: once those that show now are all in it, when it is full, and at the
 *  end. Each hand-over lays every tile out again, so not after every frame. */
export const isDue = (batch: Picture[], left: Picture[], size: number): boolean =>
  batch.length > 0 &&
  (left.length === 0 || batch.length >= size || (batch.some(({ shown }) => shown) && !left.some(({ shown }) => shown)))

/** Every image the places need, each once, in the order their tiers show from `zoom`. */
export function picturesFor(places: Place[], scheme: Scheme, zoom: number): Picture[] {
  const byName = new Map<string, Omit<Picture, 'shown'> & { wait: number }>()
  for (const place of places) {
    const name = imageOf(place, scheme)
    const soon = wait(place, zoom)
    if ((byName.get(name)?.wait ?? Infinity) > soon) byName.set(name, { name, place, wait: soon })
  }
  return [...byName.values()]
    .sort((a, b) => a.wait - b.wait)
    .map(({ name, place, wait: soon }) => ({ name, place, shown: soon === 0 }))
}

/** How soon a place's marker shows from `zoom`: 0 in view, then by the levels to zoom in, then those further out. */
function wait(place: Place, zoom: number): number {
  const zooms = markerZooms(place)
  if (fade('marker', zoom, zooms) > 0) return 0
  return zooms.fullFrom > zoom ? zooms.fullFrom - zoom : 100 + zoom - (zooms.handover ?? zoom)
}

const NONE = new Set<string>()
