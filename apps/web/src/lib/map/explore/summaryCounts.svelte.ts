import type { QueryResource } from '$lib/sync/resource/resource.svelte'
import { isOnline } from '$lib/ui/connectivity/online.svelte'
import type { ParsedRouteFilter } from '@grnyte/shared/map/explore/filter'
import { answersFromSummary, countsFromSummary, inGradeRange, withoutRoutes } from '@grnyte/shared/map/explore/summary'
import type { QueryPhase } from '@grnyte/shared/sync/phase'

const ANSWERED: QueryPhase = { empty: false, kind: 'answered' }

export interface SummaryReads {
  routesByIds: (ids: () => number[], opts: { enabled: () => boolean }) => QueryResource<SentRoute[]>
  userAscentList: (
    userId: () => number | undefined,
    enabled: () => boolean,
  ) => QueryResource<{ routeFk: number; type: string }[]>
}
type SentRoute = Parameters<typeof withoutRoutes>[1][number]

type SummaryBlock = Parameters<typeof countsFromSummary>[0][number]

/**
 * The map's per-block counts from the block summaries, for the filters they answer (see `answersFromSummary`),
 * less the reader's sends for "not sent yet". `counts` is undefined when the summaries cannot answer.
 */
export function createSummaryCounts(
  filters: () => ParsedRouteFilter,
  userId: () => number | undefined,
  blocks: QueryResource<readonly SummaryBlock[]>,
  reads: SummaryReads,
) {
  const fromSummary = $derived(answersFromSummary(filters()))
  const todo = $derived(fromSummary && filters().ascentStatus === 'todo')
  const ascents = reads.userAscentList(userId, () => todo)
  const sentSet = $derived(
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- rebuilt inside $derived, never mutated
    new Set(ascents.data.filter((ascent) => ascent.type !== 'attempt').map((ascent) => ascent.routeFk)),
  )
  const sentIds = $derived([...sentSet])
  const sent = reads.routesByIds(() => sentIds, { enabled: () => todo })
  const counts = $derived.by(() => {
    if (!fromSummary) return undefined
    const all = countsFromSummary(blocks.data, filters().filter)
    return todo ? withoutRoutes(all, sent.data, filters().filter) : all
  })
  const phase = $derived.by((): QueryPhase => {
    // A reader not known yet (a reload loads them after the map) is not a reader with no sends; offline, maybe never.
    if (todo && userId() == null) return isOnline() ? { kind: 'loading' } : { excluded: false, kind: 'unavailable' }
    // The counts need every input: ascents on hand whose routes still load subtract nothing yet. No sends, no read.
    const inputs = todo ? [ascents.phase, ...(sentIds.length > 0 ? [sent.phase] : []), blocks.phase] : [blocks.phase]
    return (
      inputs.find((input) => input.kind === 'loading') ?? inputs.find((input) => input.kind !== 'answered') ?? ANSWERED
    )
  })

  return {
    get counts() {
      return counts
    },
    get fromSummary() {
      return fromSummary
    },
    /** Whether a route counts under the summaries: the filter's grade range, less the reader's sends. */
    kept: (route: { gradeFk: number | undefined; id: number }) =>
      inGradeRange(filters().filter, route.gradeFk) && !(todo && sentSet.has(route.id)),
    get phase() {
      return phase
    },
  }
}
