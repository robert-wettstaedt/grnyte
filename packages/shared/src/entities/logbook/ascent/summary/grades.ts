import { ascentStatusByRoute, type StatusAscent } from '#entities/logbook/ascent/summary/status'

export interface GradedAscent extends StatusAscent {
  /** The route's community grade. */
  routeGradeFk: number | undefined
}

/** Routes per community grade id: each sent route counts once, by its status, and a route without a grade not at all.
 *  `flashOnly` counts those whose status is a flash, so not one that was repeated. */
export function gradeCounts(ascents: readonly GradedAscent[], flashOnly: boolean): Map<number, number> {
  const status = ascentStatusByRoute(ascents)
  const grades = routeGrades(ascents)
  const counts = new Map<number, number>()
  for (const [routeFk, type] of status) {
    const counted = flashOnly ? type === 'flash' : type !== 'attempt'
    if (!counted) {
      continue
    }
    const grade = grades.get(routeFk)
    if (grade == null) {
      continue
    }
    counts.set(grade, (counts.get(grade) ?? 0) + 1)
  }
  return counts
}

/** First-seen community grade per route (`routeGradeFk`). */
export function routeGrades(ascents: readonly GradedAscent[]): Map<number, number | undefined> {
  const byRoute = new Map<number, number | undefined>()
  for (const ascent of ascents) {
    if (!byRoute.has(ascent.routeFk)) {
      byRoute.set(ascent.routeFk, ascent.routeGradeFk)
    }
  }
  return byRoute
}
