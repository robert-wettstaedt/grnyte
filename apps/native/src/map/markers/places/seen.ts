import type { LonLatBounds } from '@grnyte/shared/map/layers/stored'
import type { Place } from './places'

/** Whether `place` or its outline reaches into `box`, in degrees: west, south, east, north. Without a box every place
 *  does. */
export function isSeen({ at, hull = [at] }: Pick<Place, 'at' | 'hull'>, box: LonLatBounds | undefined): boolean {
  if (box == null) return true
  let [west, south, east, north] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const [long, lat] of hull) {
    west = Math.min(west, long)
    south = Math.min(south, lat)
    east = Math.max(east, long)
    north = Math.max(north, lat)
  }
  // Across the 180th meridian the box counts on past 180, and the places do not.
  const turn = 360 * Math.round(((box[0] + box[2]) / 2 - at[0]) / 360)
  return west + turn <= box[2] && east + turn >= box[0] && south <= box[3] && north >= box[1]
}
