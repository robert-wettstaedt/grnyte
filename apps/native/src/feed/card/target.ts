import type { EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
import type { FeedEntity } from '../ascent/entity'

type View = Pick<EventCardView<FeedEntity>, 'headline' | 'rows'>

/** Its one row is named after the region, but refers to the newest thing that was imported. */
const isImport = ({ headline }: View) => headline.key === 'events_groupImport'

export const isAscents = (view: View) =>
  !isImport(view) && view.rows.length > 0 && view.rows.every(({ ref }) => ref.type === 'ascent')

/** A place on the map, a page, or one that is not built yet. */
export type Target = { gap: 'user-page' } | { page: string } | { place: string }

/** Where an entry about one thing leads. */
export function targetOf(view: View): Target | undefined {
  const [row, another] = view.rows
  if (row == null || another != null || row.state !== 'entity' || isImport(view)) return undefined
  switch (row.ref.type) {
    case 'area':
    case 'block':
      return { place: `${row.ref.type}-${row.ref.id}` }
    case 'route':
      return { page: `/routes/${row.ref.id}` }
    case 'user':
      return { gap: 'user-page' }
    default:
      return undefined
  }
}
