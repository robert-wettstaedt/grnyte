import { rungSpans, scaleRungs, type Grade, type GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import { rungCounts } from '@grnyte/shared/entities/guidebook/grade/range'

export interface Column {
  /** 0 keeps an empty place. */
  count: number
  id: number
  label: string
}

/** A single vote stands among its neighbours, or its bar would fill the card and compare with nothing. */
const FEWEST = 5

/** How far a badge below a bar grows with the text size. The columns do not, and it would reach over the card's edge. */
export const BADGE_GROWS = 1.5

/** Whether a column has a badge when only `room` of `count` fit: every one, every second and so on, to both sides of `from`. */
export const badged = (count: number, room: number, from: number) => (index: number) =>
  Math.abs(index - from) % Math.ceil(count / Math.max(1, room)) === 0

/** One column per grade of the reader's scale, from the lowest to the highest that got a vote, and at least `FEWEST`. */
export function columnsOf(grades: Grade[], scale: GradingScale, countByGrade: ReadonlyMap<number, number>): Column[] {
  const rungs = scaleRungs(grades, scale)
  const counts = rungCounts(grades, rungSpans(grades, rungs), countByGrade)
  const low = counts.findIndex((count) => count > 0)
  if (low < 0) return []
  const high = counts.findLastIndex((count) => count > 0)
  const voted = high - low + 1
  const size = Math.max(FEWEST, voted)
  const first = Math.max(0, Math.min(low - Math.floor((size - voted) / 2), rungs.length - size))
  return rungs.map(({ id, label }, i) => ({ count: counts[i], id, label })).slice(first, first + size)
}
