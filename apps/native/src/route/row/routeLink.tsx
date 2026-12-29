import { ASCENT_TYPES, type AscentType } from '../../ascents/types'
import type { RowTopo } from '../../topo/data/topoQuery'
import type { CardLink } from '../../ui/kind/CardRow'
import { ratingWords } from '../ratingWords'
import { RouteMarks } from './RouteMarks'

interface Options extends Pick<CardLink, 'detail' | 'photoComing'> {
  /** A grade as it reads in the reader's scale, once the grades have arrived. */
  gradeOf: (gradeFk: number) => string | undefined
  onPress: () => void
  /** How the climber the list is about did on it. */
  type?: AscentType
}

interface Route {
  /** The community's. */
  gradeFk?: number
  id: number
  name: string
  /** The community's. */
  rating: number
  topo?: RowTopo
}

/** A route as a row of a card: its grade and stars at the end, and how it was climbed. */
export function routeLink({ gradeFk, id, name, rating, topo }: Route, { gradeOf, type, ...row }: Options): CardLink {
  const grade = gradeFk == null ? undefined : gradeOf(gradeFk)
  return {
    ...row,
    end: <RouteMarks grade={grade} gradeFk={gradeFk} rating={rating} type={type} />,
    key: `route-${id}`,
    kind: 'route',
    name,
    spoken: [type && ASCENT_TYPES[type].went(), grade, ratingWords(rating)].filter(Boolean).join(', '),
    topo,
  }
}
