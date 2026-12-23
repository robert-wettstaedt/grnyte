export type AscentStatus = 'done' | 'project' | 'todo'

export interface ParsedRouteFilter {
  /** Ascent status, filtered client-side from the signed-in user's ascents. */
  ascentStatus: AscentStatus | undefined
  /** Whether to keep only the user's favorited routes (client-side). */
  favoritesOnly: boolean
  /** What the route query answers itself. */
  filter: RouteFilter
}

/** The reader's choices the route query knows; an absent one is off. */
export interface RouteFilter {
  firstAscensionists?: number[]
  hasBeta?: boolean
  hasTopo?: boolean
  maxGrade?: number
  minGrade?: number
  minRating?: number
  tags?: string[]
}

/** True when any route filter is currently applied. */
export const isParsedFilterActive = (parsed: ParsedRouteFilter): boolean =>
  Object.values(parsed.filter).some((value) => value !== undefined) ||
  parsed.ascentStatus !== undefined ||
  parsed.favoritesOnly
