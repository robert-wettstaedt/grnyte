const FIRST = 0.44
const STEP = 0.09
export const RISE = 0.12
export const FALL = 0.7
export const PEAK = 2.2

/** How bright a face is at a time of the entrance, where 1 is its own colour. The faces light one after the other. */
export function light(time: number, face: number) {
  'worklet'
  const since = time - FIRST - STEP * face
  if (since <= 0 || since >= RISE + FALL) return 1
  // Up fast and down slowly, each eased out.
  const share = since < RISE ? 1 - (1 - since / RISE) ** 3 : (1 - (since - RISE) / FALL) ** 3
  return 1 + (PEAK - 1) * share
}

/** A fill under that light: every channel brighter, none past white. */
export function lit(fill: ArrayLike<number>, by: number) {
  'worklet'
  return [Math.min(1, fill[0] * by), Math.min(1, fill[1] * by), Math.min(1, fill[2] * by), fill[3]]
}
