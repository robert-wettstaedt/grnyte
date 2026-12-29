import type { ascentActionSchema } from '#entities/logbook/ascent/schema'
import type * as z from '#forms/zod'

export type AscentType = z.output<typeof ascentActionSchema>['type']

/** What the status of a route is read from. */
export interface StatusAscent {
  routeFk: number
  type: AscentType
}

/** A repeat outranks the send that earned it, and any send a later attempt. */
const PRIORITY: Record<AscentType, number> = { attempt: 1, flash: 3, redpoint: 2, repeat: 4 }

/** The highest-priority ascent type per route: the status a route row shows. */
export function ascentStatusByRoute(ascents: readonly StatusAscent[]): Map<number, AscentType> {
  const byRoute = new Map<number, AscentType>()
  for (const ascent of ascents) {
    const current = byRoute.get(ascent.routeFk)
    if (current == null || PRIORITY[ascent.type] > PRIORITY[current]) {
      byRoute.set(ascent.routeFk, ascent.type)
    }
  }
  return byRoute
}
