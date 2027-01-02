import type { AscentType } from '../../../ascents/types'
import { m } from '../../../paraglide/messages'
import { routeLink } from '../../../route/row/routeLink'
import type { ListSelection } from '../../../select/useSelection'
import type { GradeOf } from '../../../settings/useGradeOf'
import type { CardLink } from '../../../ui/kind/CardRow'
import { idOf } from '../../markers/places/places'
import type { Details, PlaceLink, RouteLink } from '../body/data/details'

/** The rows of a place, below their heading. */
export interface Inside {
  /** The heading says what all of them are. */
  alike: boolean
  /** How many there are, in words, at the heading's end. */
  count?: string
  links: CardLink[]
  title: string
}

interface Options {
  gradeOf: GradeOf
  onOpen: (link: PlaceLink | RouteLink) => void
  /** For who may edit the place: its rows can be ticked. */
  selection?: Pick<ListSelection, 'active' | 'longPress' | 'picked' | 'start' | 'toggle'>
  /** How the reader did on each route, by its id. */
  types: ReadonlyMap<number, AscentType>
}

/** What a place lists: a block its routes, an area the areas in it or else its blocks. */
const listed = ({ areas, kind }: Details) => (kind === 'block' ? 'routes' : areas.length > 0 ? 'areas' : 'blocks')

/** The rows of what a place holds. While they are ticked, the count makes room for "Select all". */
export function insideOf(details: Details, { gradeOf, onOpen, selection, types }: Options) {
  // Kept while selecting: a row that loses it during the hold takes the release as a press, and unticks itself.
  const hold = (held: () => void) => (selection?.longPress ? held : undefined)
  /** A press opens the row, or ticks it while its list is in select mode. */
  const press = (id: number, open: () => void, selected = selection?.picked.includes(id)) =>
    selection?.active
      ? { onLongPress: hold(() => selection?.toggle(id)), onPress: () => selection.toggle(id), selected }
      : { onLongPress: hold(() => selection?.start(id)), onPress: open, selected: selection ? null : undefined }
  const placeRow = (link: PlaceLink) => ({ ...link, ...press(idOf(link.key), () => onOpen(link)) })
  const { areas, blocks, routes } = details
  const folder = listed(details)
  const count = (words: string) => (selection?.active ? undefined : words)
  if (folder === 'routes') {
    const links = routes.map((link) =>
      routeLink(link, { gradeOf, type: types.get(link.id), ...press(link.id, () => onOpen(link)) }),
    )
    return groupOf(true, links, m.common_routes())
  }
  // Sectors can stand among them, so those rows say which.
  if (folder === 'areas')
    return groupOf(false, areas.map(placeRow), m.common_areas(), count(m.areas_count({ count: areas.length })))
  return groupOf(true, blocks.map(placeRow), m.common_blocks(), count(m.blocks_count({ count: blocks.length })))
}

const groupOf = (alike: boolean, links: CardLink[], title: string, count?: string): Inside | undefined =>
  links.length > 0 ? { alike, count, links, title } : undefined

/** The rows a place lists, as the move page names them: the folder of its address and their numbers. */
export function heldOf(details: Details) {
  const folder = listed(details)
  const ids = folder === 'routes' ? details.routes.map(({ id }) => id) : details[folder].map(({ key }) => idOf(key))
  return { folder, ids }
}
