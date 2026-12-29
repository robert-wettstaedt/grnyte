import type { AscentType } from '../../ascents/types'
import { routeLink } from '../../route/row/routeLink'
import type { CardLink } from '../../ui/kind/CardRow'
import type { RouteRow } from './routes'

export interface CardOptions {
  /** The line below the name. Left out, where the route lies. */
  detailOf?: (route: RouteRow) => string
  /** A grade as it reads in the reader's scale, once the grades have arrived. */
  gradeOf: (gradeFk: number) => string | undefined
  onOpen: (id: number) => void
  /** How the climber did on each, by the route's id. */
  types?: ReadonlyMap<number, AscentType>
}

/** A route of a list on a climber's profile as a row of its card. */
export function cardLink(route: RouteRow, { detailOf, gradeOf, onOpen, types }: CardOptions): CardLink {
  // Every route lies in a block: without one, it is on its way.
  const detail = detailOf ? detailOf(route) : route.places.join(', ') || null
  return routeLink(
    { ...route, rating: route.rating ?? 0, topo: route.topo ?? undefined },
    {
      detail,
      gradeOf,
      onPress: () => onOpen(route.id),
      photoComing: route.topo === undefined,
      type: types?.get(route.id),
    },
  )
}
