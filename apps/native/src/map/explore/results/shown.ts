/** More than this is not a list anyone reads: the text gets longer instead. */
export const SHOWN = 50
/** At this step all rows are there. */
export const LAST_STEP = 10
const STEP = 4
/** Just below the height of a row at the usual text size. */
const ROW = 60

/** How many results are drawn at a step: as many as fill the window first, or an old phone shows none of them until the
 *  last one is built. */
export const rowsAt = (step: number, height: number): number =>
  step >= LAST_STEP ? SHOWN : Math.min(SHOWN, Math.ceil(height / ROW) + step * STEP)
