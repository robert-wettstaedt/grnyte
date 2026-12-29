import { rungSpans, scaleRungs, type Grade, type GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import { rungCounts } from '@grnyte/shared/entities/guidebook/grade/range'

export interface Column {
  /** 0 keeps an empty place. */
  count: number
  /** Every stored grade it counts: in the V scale one name can stand for several. */
  grades: number[]
  /** The first of them. */
  id: number
  label: string
}

/** A single grade stands among its neighbours, or its bar would fill the card and compare with nothing. */
const FEWEST = 5

/** One column per grade of the reader's scale, from the lowest to the highest with a count, and at least `FEWEST`. */
export function columnsOf(grades: Grade[], scale: GradingScale, countByGrade: ReadonlyMap<number, number>): Column[] {
  const rungs = scaleRungs(grades, scale)
  const spans = rungSpans(grades, rungs)
  const counts = rungCounts(grades, spans, countByGrade)
  const low = counts.findIndex((count) => count > 0)
  if (low < 0) return []
  const high = counts.findLastIndex((count) => count > 0)
  const counted = high - low + 1
  const size = Math.max(FEWEST, counted)
  const first = Math.max(0, Math.min(low - Math.floor((size - counted) / 2), rungs.length - size))
  return rungs.slice(first, first + size).map(({ id, label }, i) => {
    const span = spans[first + i]
    return {
      count: counts[first + i],
      grades: grades.slice(span.first, span.last + 1).map((grade) => grade.id),
      id,
      label,
    }
  })
}
