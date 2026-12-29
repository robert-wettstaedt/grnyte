import { routeGrades } from '@grnyte/shared/entities/logbook/ascent/summary/grades'
import { ascentStatusByRoute } from '@grnyte/shared/entities/logbook/ascent/summary/status'
import type { UserAscentDetail } from '../model/dto'

export interface ProfileStats {
  /** Distinct days climbed. */
  daysOut: number
  /** Highest community grade among sent routes, or undefined when nothing is sent. */
  hardestGradeFk: number | undefined
  /** Distinct routes sent, i.e. flashed, redpointed or repeated. Anything but an attempt. */
  sends: number
}

/** Headline numbers for the profile header, derived from a user's ascents. */
export function deriveStats(ascents: readonly UserAscentDetail[]): ProfileStats {
  const status = ascentStatusByRoute(ascents)
  const grades = routeGrades(ascents)
  const days = new Set<number>()
  for (const ascent of ascents) {
    if (ascent.dateTime != null) {
      days.add(ascent.dateTime)
    }
  }

  let sends = 0
  let hardestGradeFk: number | undefined
  for (const [routeFk, type] of status) {
    if (type === 'attempt') {
      continue
    }
    sends += 1
    const grade = grades.get(routeFk)
    // Grade ids run low → high, so the largest id is the hardest.
    if (grade != null && (hardestGradeFk == null || grade > hardestGradeFk)) {
      hardestGradeFk = grade
    }
  }

  return { daysOut: days.size, hardestGradeFk, sends }
}
