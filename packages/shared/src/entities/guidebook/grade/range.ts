import type { Grade, RungSpan } from '#entities/guidebook/grade/label'

// A range is `[minIndex, maxIndex]` into the grades, low to high. Its slider steps in rungs, or a V climber would
// see "V3, V3".

interface Bounds {
  maxGrade?: number
  minGrade?: number
}
type Range = [min: number, max: number]

/** A bar's height in percent: nothing for an empty rung, and never too small to see. */
export const barHeight = (count: number, tallest: number): number =>
  count === 0 || tallest === 0 ? 0 : Math.max(10, (count / tallest) * 100)

/** The grade ids a range stores. An end of the slider is no bound. */
export const boundsOf = (grades: Grade[], [min, max]: Range): Bounds => ({
  maxGrade: max >= grades.length - 1 ? undefined : grades[max].id,
  minGrade: min <= 0 ? undefined : grades[min].id,
})

/** The range that stored grade ids select. */
export function indexesOf(grades: Grade[], { maxGrade, minGrade }: Bounds): Range {
  const last = Math.max(0, grades.length - 1)
  const indexOf = (id: number | undefined, fallback: number) => {
    const index = id == null ? -1 : grades.findIndex((grade) => grade.id === id)
    return index === -1 ? fallback : index
  }
  return [indexOf(minGrade, 0), indexOf(maxGrade, last)]
}

/** The range after a thumb (0 the lower, 1 the upper) moved to `rung`: it stops at the other thumb and at the ends. */
export function moveThumb(spans: RungSpan[], [min, max]: Range, thumb: 0 | 1, rung: number): Range {
  return thumb === 0
    ? [spans[Math.max(0, Math.min(rung, rungOf(spans, max)))].first, max]
    : [min, spans[Math.min(spans.length - 1, Math.max(rung, rungOf(spans, min)))].last]
}

/** One count per rung, over the grades it covers. */
export const rungCounts = (
  grades: Grade[],
  spans: RungSpan[],
  countByGrade: ReadonlyMap<number, number> | undefined,
): number[] =>
  spans.map(({ first, last }) =>
    grades.slice(first, last + 1).reduce((sum, grade) => sum + (countByGrade?.get(grade.id) ?? 0), 0),
  )

/** Which rung a grade index falls in. Clamped, so a bound off the end still lands. */
export function rungOf(spans: RungSpan[], index: number): number {
  const found = spans.findIndex(({ first, last }) => index >= first && index <= last)
  return found < 0 ? Math.min(Math.max(index, 0), spans.length - 1) : found
}
