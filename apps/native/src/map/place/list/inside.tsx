import type { AscentType } from '../../../ascents/types'
import { m } from '../../../paraglide/messages'
import { routeLink } from '../../../route/row/routeLink'
import type { GradeOf } from '../../../settings/useGradeOf'
import type { CardLink } from '../../../ui/kind/CardRow'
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
  /** How the reader did on each route, by its id. */
  types: ReadonlyMap<number, AscentType>
}

/** What a place holds: a block its routes, an area the areas in it or else its blocks. */
export function insideOf({ areas, blocks, kind, routes }: Details, { gradeOf, onOpen, types }: Options) {
  const placeRow = (link: PlaceLink) => ({ ...link, onPress: () => onOpen(link) })
  if (kind === 'block') {
    const links = routes.map((link) =>
      routeLink(link, { gradeOf, onPress: () => onOpen(link), type: types.get(link.id) }),
    )
    return groupOf(true, links, m.common_routes())
  }
  // Sectors can stand among them, so those rows say which.
  if (areas.length > 0)
    return groupOf(false, areas.map(placeRow), m.common_areas(), m.areas_count({ count: areas.length }))
  return groupOf(true, blocks.map(placeRow), m.common_blocks(), m.blocks_count({ count: blocks.length }))
}

const groupOf = (alike: boolean, links: CardLink[], title: string, count?: string): Inside | undefined =>
  links.length > 0 ? { alike, count, links, title } : undefined
