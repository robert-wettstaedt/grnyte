import type { ReactNode } from 'react'
import { View } from 'react-native'
import { m } from '../../../paraglide/messages'
import { ratingWords } from '../../../route/ratingWords'
import { RouteMarks } from '../../../route/RouteMarks'
import { BelongsTo } from '../../../route/section/BelongsTo'
import { SectionHeading } from '../../../route/section/SectionHeading'
import { LinkCard } from '../../../ui/kind/LinkCard'
import type { Details, PlaceLink, RouteLink } from './data/details'

interface Props {
  /** The row of buttons. */
  actions: ReactNode
  /** The row that copies them. */
  coordinates?: ReactNode
  details: Details
  /** The place's location line. */
  distance?: ReactNode
  /** A grade as it reads in the reader's scale, once the grades have arrived. */
  gradeOf: (gradeFk: number | undefined) => string | undefined
  onOpen: (link: PlaceLink | RouteLink) => void
}

/** What stands under a place's header: its parent, what can be done with it and what it holds. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function PlaceBody({ actions, coordinates, details, distance, gradeOf, onOpen }: Props) {
  const { areas, blocks, kind, parent, region, routes } = details
  const routeRow = (link: RouteLink) => {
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
  }
  const placeRow = (link: PlaceLink) => ({ ...link, onPress: () => onOpen(link) })
  const inside =
    kind === 'block'
      ? { alike: true, links: routes.map(routeRow), title: m.common_routes() }
      : areas.length > 0
        ? // Sectors can stand among them, so those rows say which.
          { alike: false, links: areas.map(placeRow), title: m.common_areas() }
        : { alike: true, links: blocks.map(placeRow), title: m.common_blocks() }
  return (
    <>
      {parent != null && (
        // Takes back the gap `SheetHeader` ends with.
        <View style={{ marginTop: -12 }}>
          <BelongsTo kind={parent.kind} name={parent.name} onPress={() => onOpen(parent)} region={region} />
        </View>
      )}
      {distance}
      <View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>{actions}</View>
      {coordinates}
      {inside.links.length > 0 && (
        <>
          <SectionHeading title={inside.title} />
          <LinkCard alike={inside.alike} links={inside.links} />
        </>
      )}
    </>
  )
}
