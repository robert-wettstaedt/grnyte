import { m } from '../../../paraglide/messages'
import { ratingWords } from '../../../route/ratingWords'
import { RouteMarks } from '../../../route/RouteMarks'
import type { CardLink } from '../../../ui/kind/CardRow'
import type { Details, PlaceLink, RouteLink } from '../body/data/details'

/** The rows of a place, below their heading. */
export interface Inside {
  /** The heading says what all of them are. */
  alike: boolean
  links: CardLink[]
  title: string
}

interface Options {
  /** A grade as it reads in the reader's scale, once the grades have arrived. */
  gradeOf: (gradeFk: number | undefined) => string | undefined
  onOpen: (link: PlaceLink | RouteLink) => void
}

/** What a place holds: a block its routes, an area the areas in it or else its blocks. */
export function insideOf({ areas, blocks, kind, routes }: Details, { gradeOf, onOpen }: Options) {
  const placeRow = (link: PlaceLink) => ({ ...link, onPress: () => onOpen(link) })
  if (kind === 'block') {
    const links = routes.map((link) => {
      const { gradeFk, id, kind, name, rating, topo } = link
      const grade = gradeOf(gradeFk)
      return {
        end: <RouteMarks grade={grade} gradeFk={gradeFk} rating={rating} />,
        key: `route-${id}`,
        kind,
        name,
        onPress: () => onOpen(link),
        spoken: [gradeFk != null && grade, ratingWords(rating)].filter(Boolean).join(', '),
        topo,
      }
    })
    return groupOf(true, links, m.common_routes())
  }
  // Sectors can stand among them, so those rows say which.
  if (areas.length > 0) return groupOf(false, areas.map(placeRow), m.common_areas())
  return groupOf(true, blocks.map(placeRow), m.common_blocks())
}

const groupOf = (alike: boolean, links: CardLink[], title: string): Inside | undefined =>
  links.length > 0 ? { alike, links, title } : undefined
