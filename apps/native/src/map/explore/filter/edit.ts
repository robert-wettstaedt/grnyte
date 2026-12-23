import type { FirstAscensionistGroup } from '@grnyte/shared/entities/guidebook/firstAscensionist/group'
import type { AscentStatus, ParsedRouteFilter, RouteFilter } from '@grnyte/shared/map/explore/filter'
import { inGradeRange } from '@grnyte/shared/map/explore/summary'

/** A picker's choice for "no filter". */
type Any = 'any'

/** People, not rows: a climber has one in every region. */
export const chosenCount = (draft: ParsedRouteFilter, climbers: readonly FirstAscensionistGroup[]): number =>
  climbers.filter((climber) => isChosen(draft, climber)).length

export const isChosen = ({ filter }: ParsedRouteFilter, { ids }: FirstAscensionistGroup): boolean =>
  ids.some((id) => filter.firstAscensionists?.includes(id))

/** Routes of `totals`, counted without a grade range, that a range leaves. One without a grade is in no range. */
export function routesLeft(
  { countByGrade, total }: { countByGrade: ReadonlyMap<number, number>; total: number },
  range: Pick<RouteFilter, 'maxGrade' | 'minGrade'>,
): number {
  if (range.minGrade == null && range.maxGrade == null) return total
  return [...countByGrade].reduce((sum, [grade, n]) => (inGradeRange(range, grade) ? sum + n : sum), 0)
}

export function toggleClimber(draft: ParsedRouteFilter, climber: FirstAscensionistGroup): ParsedRouteFilter {
  const { firstAscensionists: ids = [] } = draft.filter
  const next = isChosen(draft, climber) ? ids.filter((id) => !climber.ids.includes(id)) : [...ids, ...climber.ids]
  return withPart(draft, { firstAscensionists: some(next) })
}

export function toggleTag(draft: ParsedRouteFilter, tag: string): ParsedRouteFilter {
  const { tags = [] } = draft.filter
  return withPart(draft, { tags: some(tags.includes(tag) ? tags.filter((other) => other !== tag) : [...tags, tag]) })
}

export const withAscents = (draft: ParsedRouteFilter, value: Any | AscentStatus): ParsedRouteFilter => ({
  ...draft,
  ascentStatus: value === 'any' ? undefined : value,
})

export const withMedia = (draft: ParsedRouteFilter, key: 'hasBeta' | 'hasTopo', on: boolean): ParsedRouteFilter =>
  withPart(draft, { [key]: on || undefined })

export const withPart = (draft: ParsedRouteFilter, part: RouteFilter): ParsedRouteFilter => ({
  ...draft,
  filter: { ...draft.filter, ...part },
})

export const withRating = (draft: ParsedRouteFilter, value: Any | number): ParsedRouteFilter =>
  withPart(draft, { minRating: value === 'any' ? undefined : value })

/** An empty list is no filter. */
const some = <T>(list: T[]): T[] | undefined => (list.length > 0 ? list : undefined)
