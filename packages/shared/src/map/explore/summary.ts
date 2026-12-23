import type { ParsedRouteFilter, RouteFilter } from '#map/explore/filter'

export type Counts = { gradeCountByBlock: Map<number, Map<number, number>>; routeCountByBlock: Map<number, number> }
type GradeRange = Pick<RouteFilter, 'maxGrade' | 'minGrade'>

const isRanged = (range: GradeRange) => range.minGrade != null || range.maxGrade != null
const inRange = (range: GradeRange, grade: number) =>
  (range.minGrade == null || grade >= range.minGrade) && (range.maxGrade == null || grade <= range.maxGrade)

export interface SummaryBlock {
  gradeCounts: Map<number, number>
  id: number
  routeCount: number
}

/** Whether the blocks' grade summaries alone answer this filter: none, a grade range, and "not sent yet" (the
 *  summary minus the reader's own sends, see {@link withoutRoutes}). */
export function answersFromSummary(parsed: ParsedRouteFilter): boolean {
  if ((parsed.ascentStatus !== undefined && parsed.ascentStatus !== 'todo') || parsed.favoritesOnly) return false
  return Object.entries(parsed.filter).every(
    ([key, value]) => value === undefined || key === 'minGrade' || key === 'maxGrade',
  )
}

/** The map's per-block counts from the routes a filter keeps. */
export function countsFromRoutes(
  routes: readonly { blockFk: null | number; gradeFk: null | number | undefined }[],
): Counts {
  const gradeCountByBlock = new Map<number, Map<number, number>>()
  const routeCountByBlock = new Map<number, number>()
  for (const { blockFk, gradeFk } of routes) {
    if (blockFk == null) continue
    routeCountByBlock.set(blockFk, (routeCountByBlock.get(blockFk) ?? 0) + 1)
    if (gradeFk == null) continue
    const grades = gradeCountByBlock.get(blockFk) ?? new Map<number, number>()
    gradeCountByBlock.set(blockFk, grades.set(gradeFk, (grades.get(gradeFk) ?? 0) + 1))
  }
  return { gradeCountByBlock, routeCountByBlock }
}

/** The map's per-block counts from the summaries, the shape {@link countsFromRoutes} gives for route rows.
 *  A block with nothing to count is absent, which is how the narrowing reads "holds no matching route". */
export function countsFromSummary(blocks: readonly SummaryBlock[], range: GradeRange): Counts {
  const ranged = isRanged(range)
  const gradeCountByBlock = new Map<number, Map<number, number>>()
  const routeCountByBlock = new Map<number, number>()
  for (const block of blocks) {
    const grades = ranged
      ? new Map([...block.gradeCounts].filter(([grade]) => inRange(range, grade)))
      : block.gradeCounts
    // Ungraded routes count only without a range, as the route query's `>=`/`<=` drops a null grade.
    const total = ranged ? [...grades.values()].reduce((sum, n) => sum + n, 0) : block.routeCount
    if (total === 0) continue
    routeCountByBlock.set(block.id, total)
    gradeCountByBlock.set(block.id, grades)
  }
  return { gradeCountByBlock, routeCountByBlock }
}

/** {@link countsFromSummary}'s counts less `routes` (the reader's sends), for "not sent yet". A route the range
 *  already left out is skipped, and a block left with nothing is dropped. */
export function withoutRoutes(
  counts: Counts,
  routes: readonly { blockFk: number; gradeFk: number | undefined }[],
  range: GradeRange,
): Counts {
  const routeCountByBlock = new Map(counts.routeCountByBlock)
  const gradeCountByBlock = new Map([...counts.gradeCountByBlock].map(([id, grades]) => [id, new Map(grades)]))
  for (const { blockFk, gradeFk } of routes) {
    if (!inGradeRange(range, gradeFk)) continue
    const total = routeCountByBlock.get(blockFk)
    if (total == null) continue
    if (total <= 1) {
      routeCountByBlock.delete(blockFk)
      gradeCountByBlock.delete(blockFk)
      continue
    }
    routeCountByBlock.set(blockFk, total - 1)
    const grades = gradeCountByBlock.get(blockFk)
    const n = gradeFk == null ? undefined : grades?.get(gradeFk)
    if (grades == null || gradeFk == null || n == null) continue
    if (n <= 1) grades.delete(gradeFk)
    else grades.set(gradeFk, n - 1)
  }
  return { gradeCountByBlock, routeCountByBlock }
}

/** Whether one route's community grade passes the range, as the route query's `>=`/`<=` would. */
export const inGradeRange = (range: GradeRange, gradeFk: number | undefined): boolean =>
  !isRanged(range) || (gradeFk != null && inRange(range, gradeFk))

/** The counts of every block together: the filter sheet's route count and its grade bars. */
export function totalsOf({ gradeCountByBlock, routeCountByBlock }: Counts): {
  countByGrade: Map<number, number>
  total: number
} {
  let total = 0
  for (const n of routeCountByBlock.values()) total += n
  const countByGrade = new Map<number, number>()
  for (const grades of gradeCountByBlock.values()) {
    for (const [grade, n] of grades) countByGrade.set(grade, (countByGrade.get(grade) ?? 0) + n)
  }
  return { countByGrade, total }
}
