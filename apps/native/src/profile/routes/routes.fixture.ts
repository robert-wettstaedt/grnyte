import { ROW_TOPO } from '../../topo/drawing/stories.fixture'
import type { RouteRow } from './routes'

const NAMES = ['Morning Traverse', 'Left Heel', 'Schattenkante', 'The long way around the roof', 'Slab', 'Riss', 'Dach']

/** Nine routes of a list on a profile, every third without a photo. */
export const ROUTES = Array.from({ length: 9 }, (_, id): RouteRow => ({
  gradeFk: [19, 16, 21][id % 3],
  id,
  name: NAMES[id % NAMES.length],
  places: ['North Forest', 'Block 4'],
  rating: id % 4,
  topo: id % 3 === 2 ? null : ROW_TOPO,
}))
