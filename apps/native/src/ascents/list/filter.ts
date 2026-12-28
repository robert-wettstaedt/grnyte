import { missing, type Read } from '../../sync/read/missing'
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

export type ListState = 'empty' | 'failed' | 'loading' | 'notDownloaded' | 'notFound' | 'rows'

/** What the page shows. Nothing is missing before its stream has arrived: a route needs the guidebook, an ascent the activity. */
export function listState(read: {
  activitySynced: boolean
  ascentsRead: Read
  guidebookSynced: boolean
  offline: boolean
  route: unknown
  routeRead: Read
  /** How many the filter leaves. */
  shown: number
  userId: number | undefined
  /** Only all of them count: a part, as the reader's own that wait to upload, does not say who climbed the route. */
  whole?: boolean
}): ListState {
  const { offline } = read
  if (read.route == null) {
    const why = missing({ ...read.routeRead, offline, synced: read.guidebookSynced })
    return why === 'gone' ? 'notFound' : why
  }
  // Before it is known who reads, their own ascents would show among the others.
  const part = read.whole && !(read.activitySynced && read.ascentsRead.answered)
  if (read.shown > 0 && !part) return read.userId == null ? 'loading' : 'rows'
  const why = missing({ ...read.ascentsRead, offline, synced: read.activitySynced })
  return why === 'gone' ? 'empty' : why
}
