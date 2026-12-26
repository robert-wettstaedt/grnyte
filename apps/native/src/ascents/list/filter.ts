import type { Ascent } from '../ascent'
import { TYPE_ORDER, type AscentType } from '../types'

export type TypeFilter = 'all' | AscentType

/** The choices of the type filter in the form's order, "All" first, each with how many ascents it leaves. */
export const filterChoices = (ascents: readonly Pick<Ascent, 'type'>[]): { count: number; key: TypeFilter }[] => [
  { count: ascents.length, key: 'all' },
  ...TYPE_ORDER.map((key) => ({ count: ascents.filter(({ type }) => type === key).length, key })),
]

export interface TypeFilterProps {
  choices: ReturnType<typeof filterChoices>
  onChange: (filter: TypeFilter) => void
  value: TypeFilter
}

export const filterAscents = <T extends Pick<Ascent, 'type'>>(ascents: readonly T[], filter: TypeFilter): T[] =>
  ascents.filter(({ type }) => filter === 'all' || type === filter)

/**
 * What the page shows. Nothing is said to be missing before its stream has arrived: a route before the guidebook,
 * an ascent before the region's activity.
 */
export function listState(read: {
  activitySynced: boolean
  ascentsRead: boolean
  guidebookSynced: boolean
  route: unknown
  routeRead: boolean
  /** How many the filter leaves. */
  shown: number
  userId: number | undefined
}): 'empty' | 'loading' | 'notFound' | 'rows' {
  if (read.route == null) return read.guidebookSynced && read.routeRead ? 'notFound' : 'loading'
  // Before it is known who reads, their own ascents would show among the others.
  if (read.userId == null) return 'loading'
  if (read.shown > 0) return 'rows'
  return read.activitySynced && read.ascentsRead ? 'empty' : 'loading'
}
