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
  return west <= box[2] && east >= box[0] && south <= box[3] && north >= box[1]
}
