// On the UI thread, inside the sheet's drag, as `media/viewer/page/zoom.ts`: a worklet takes what it calls along when it
// is defined, so what it calls comes first.
import { fitted, type Size } from '../../media/viewer/page/zoom'

/** The heights a sheet rests at, low to high: its grip alone, two parts of the window, all of it below the top inset. */
export type Heights = readonly [number, number, number, number]

export const MIDDLE = 1
/** The last height the room above still makes way for. */
export const TALL = 2
export const HIGHEST = 3
/** The room a floating bar takes, as `siblings/Bar` draws it: 48, 24 below it (Android 16), the rest to the picture. */
export const FLOATING = 80
/** How far a sheet let go at 1 dp per ms counts as carried. Less than scrolling's: one still moving a little stays. */
const CARRY_MS = 200
const RUBBER = 0.55
/** The share of the window the middle height takes: the photo keeps the larger part. */
export const SHARE = 0.36
/** The share the tall height takes: more of the list, with the photo still above it. */
const TALL_SHARE = 0.6

export const heightsOf = (header: number, window: { bottom: number; height: number; top: number }): Heights => {
  const low = header + window.bottom
  const full = window.height - window.top
  const part = (share: number) => Math.min(Math.max(low, Math.round(window.height * share)), full)
  return [Math.min(low, full), part(SHARE), part(TALL_SHARE), full]
}

/** The height under a finger that would have it at `height`: past either end it follows less and less. */
export const held = (heights: Heights, height: number): number => {
  'worklet'
  const low = heights[0]
  const full = heights[HIGHEST]
  const past = height > full ? height - full : height < low ? height - low : 0
  if (past === 0) return height
  const edge = past > 0 ? full : low
  return edge + (past * full * RUBBER) / (full + RUBBER * Math.abs(past))
}

const nearestTo = (heights: Heights, height: number): number => {
  'worklet'
  let nearest = 0
  for (let index = 1; index < heights.length; index++) {
    if (Math.abs(heights[index] - height) < Math.abs(heights[nearest] - height)) nearest = index
  }
  return nearest
}

/** Which height a sheet let go at `height` rests at, `speed` in dp per ms and upwards: the one nearest to where it
 *  would come to a stop, and never more than one past the height it was let go at. */
export const restOf = (heights: Heights, height: number, speed: number): number => {
  'worklet'
  const from = nearestTo(heights, height)
  return Math.max(from - 1, Math.min(from + 1, nearestTo(heights, height + speed * CARRY_MS)))
}

/** The height a press on the handle goes to: one up, and from the top to the lowest. */
export const nextOf = (rest: number): number => (rest + 1) % 4

/** How high the room above a sheet at `height` is. A sheet above the tall height counts as there: it covers the rest. */
export const roomAbove = (heights: Heights, height: number, windowHeight: number): number => {
  'worklet'
  return windowHeight - Math.max(heights[0], Math.min(height, heights[TALL]))
}

/** How much of what stands above shows: all of it up to the tall height, nothing under a sheet at its full height. */
export const shownAbove = (heights: Heights, height: number): number => {
  'worklet'
  const span = heights[HIGHEST] - heights[TALL]
  return span <= 0 ? 1 : 1 - Math.min(1, Math.max(0, (height - heights[TALL]) / span))
}

/** What brings content laid out in `laid` into a room `room` high, its picture of `aspect` just fitting both. */
export const moved = (laid: Size, room: number, aspect: number | undefined): { scale: number; translateY: number } => {
  'worklet'
  // Of unknown shape, it fills what it was laid out in.
  const shape = aspect ?? laid.width / laid.height
  const from = fitted(laid, shape)
  const to = fitted({ height: room, width: laid.width }, shape)
  return { scale: from.width === 0 ? 1 : to.width / from.width, translateY: (room - laid.height) / 2 }
}
