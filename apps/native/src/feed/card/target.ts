import type { EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
import type { EntryRow, FeedEntity } from '../rows/entity'

type View = Pick<EventCardView<FeedEntity>, 'headline' | 'rows'>

/** Its one row is named after the region, but refers to the newest thing that was imported. */
const isImport = ({ headline }: View) => headline.key === 'events_groupImport'

export const isAscents = (view: View) =>
  !isImport(view) && view.rows.length > 0 && view.rows.every(({ ref }) => ref.type === 'ascent')

const UPLOADS = ['events_fileUploaded', 'events_groupUploads']

/** Whether every row is a place that is still there. An upload shows its photos instead, unless it has a claim to head a row with. */
export const isPlaces = (view: Pick<EventCardView<FeedEntity>, 'accolade'> & View) =>
  (view.accolade != null || !UPLOADS.includes(view.headline.key)) && view.rows.length > 0 && view.rows.every(isPlace)

/** Not by `state`: a file outlives its place, and then stands in for it without a name. An import's row has no `places` either. */
const isPlace = ({ entity, ref }: EntryRow) =>
  (ref.type === 'area' || ref.type === 'block' || ref.type === 'route') && entity?.places != null

/** A place on the map, a page, or one that is not built yet. */
export type Target = { gap: 'user-page' } | { page: string } | { place: string }

export function leadsTo(row: EntryRow): Target | undefined {
  const { ref, state } = row
  if (ref.type === 'user') return state === 'entity' ? { gap: 'user-page' } : undefined
  if (!isPlace(row)) return undefined
  return ref.type === 'route' ? { page: `/routes/${ref.id}` } : { place: `${ref.type}-${ref.id}` }
}

/** Where an entry about one thing leads. */
export function targetOf(view: View): Target | undefined {
  const [row, another] = view.rows
  return row == null || another != null ? undefined : leadsTo(row)
}
