/** Screen points: left, top, right, bottom. */
export type Box = [left: number, top: number, right: number, bottom: number]
type Point = [x: number, y: number]

const nudge = (low: number, high: number, freeLow: number, freeHigh: number) =>
  low < freeLow ? freeLow - low : high > freeHigh ? freeHigh - high : 0

/** The least camera move that shows all of `box` inside `free`, the part of the map nothing covers. `scale` is 1, or
 *  less where the box does not fit, around `centre`, the middle of the map; `shift` moves the map after it. */
export function reveal(box: Box, free: Box, centre: Point): { scale: number; shift: Point } {
  const scale = Math.min(1, (free[2] - free[0]) / (box[2] - box[0]), (free[3] - free[1]) / (box[3] - box[1]))
  const [left, top, right, bottom] = box.map((edge, i) => centre[i % 2] + (edge - centre[i % 2]) * scale)
  return { scale, shift: [nudge(left, right, free[0], free[2]), nudge(top, bottom, free[1], free[3])] }
}
