/** Down the page to a sibling, across it to another level. */
export type Axis = 'x' | 'y'
export type Direction = 'next' | 'previous'

/** How far the old and the new content travel. */
const TRAVEL = 30

/** Where the next content comes from: below for the next one, above for the previous, its own place without motion. */
export const travelOf = (direction: Direction, still: boolean) => (still ? 0 : direction === 'next' ? TRAVEL : -TRAVEL)

/** Where the old content stands in the page that went back from `offset` to its top, so that it stays where it was seen. NaN: never scrolled. */
export function heldAt(offset: number, top: number) {
  'worklet'
  return Number.isNaN(offset) ? 0 : top - offset
}

/** The move of content that is `travel` away from its place. */
export function shiftOf(travel: number, axis: Axis = 'y') {
  'worklet'
  return axis === 'x' ? { translateX: travel } : { translateY: travel }
}
