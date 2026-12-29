import { expect, it, vi } from 'vitest'
import type { Details, RouteLink } from '../body/data/details'
import { insideOf } from './inside'

vi.mock('../../../paraglide/messages', () => ({ m: { common_routes: () => 'Routes' } }))
vi.mock('../../../ascents/types', () => ({ ASCENT_TYPES: {} }))
vi.mock('../../../route/ratingWords', () => ({ ratingWords: () => 'Not rated yet' }))
vi.mock('../../../route/row/RouteMarks', () => ({ RouteMarks: () => null }))

it('shows the icon at once for a route that nobody drew', () => {
  const route: RouteLink = { id: 1, kind: 'route', name: 'Karma', rating: 0 }
  const block = { areas: [], blocks: [], kind: 'block', routes: [route] } as unknown as Details
  const inside = insideOf(block, { gradeOf: () => undefined, onOpen: () => undefined })
  expect(inside?.links).toEqual([expect.objectContaining({ key: 'route-1', name: 'Karma', topo: undefined })])
  expect(inside?.links[0].photoComing).toBeFalsy()
})
