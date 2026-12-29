import type { Spot } from '../../../../../feed/place/map/frame'
import { growthOf } from '../../../../../feed/place/map/growth'
import type { Padding } from '../../../../../map/camera/view'

/** A name's line, before it grows with large text. */
export const LINE = 16
/** From a place to its name: half a marker and a gap. */
export const GAP = 18
/** From a name to the edge. */
const EDGE = 4
/** The credit's line at the lower edge. */
const CREDIT = 14

/** What the names need free around the two places. A name is at most half as wide as the map. */
export function edgesOf(fontScale: number) {
  const growth = growthOf(fontScale)
  const name = GAP + LINE * growth + EDGE
  return (width: number): Padding => [name, width / 4, name + CREDIT * growth + EDGE, width / 4]
}

/** Whether the first of two has its name above it, and the second one below: so they never meet, even on one spot. */
export const firstIsAbove = ([first, second]: readonly [Spot, Spot]) => first.y <= second.y
