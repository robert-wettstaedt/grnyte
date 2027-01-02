import { expect, it, vi } from 'vitest'
import type { Details, RouteLink } from '../body/data/details'
import { insideOf } from './inside'

vi.mock('../../../paraglide/messages', () => ({
  m: {
    areas_count: ({ count }: { count: number }) => `${count} areas`,
    blocks_count: ({ count }: { count: number }) => `${count} blocks`,
    common_areas: () => 'Areas',
    common_blocks: () => 'Blocks',
    common_routes: () => 'Routes',
  },
}))
vi.mock('../../../ascents/types', () => ({ ASCENT_TYPES: { flash: { went: () => 'Flashed' } } }))
vi.mock('../../../route/ratingWords', () => ({ ratingWords: () => 'Not rated yet' }))
vi.mock('../../../route/row/RouteMarks', () => ({ RouteMarks: () => null }))

it('shows the icon at once for a route that nobody drew', () => {
  const route: RouteLink = { id: 1, kind: 'route', name: 'Karma', rating: 0 }
  const block = { areas: [], blocks: [], kind: 'block', routes: [route] } as unknown as Details
  const inside = insideOf(block, { gradeOf: () => undefined, onOpen: () => undefined, types: new Map() })
  expect(inside?.links).toEqual([expect.objectContaining({ key: 'route-1', name: 'Karma', topo: undefined })])
  expect(inside?.links[0].photoComing).toBeFalsy()
})

it('says how the reader did on a route of a block, and nothing on one they never logged', () => {
  const routes = [1, 2].map((id): RouteLink => ({ id, kind: 'route', name: 'Karma', rating: 0 }))
  const block = { areas: [], blocks: [], kind: 'block', routes } as unknown as Details
  const types = new Map([[1, 'flash' as const]])
  const inside = insideOf(block, { gradeOf: () => '8A', onOpen: () => undefined, types })
  expect(inside?.links.map(({ spoken }) => spoken)).toEqual(['Flashed, 8A, Not rated yet', '8A, Not rated yet'])
})

it("counts the areas or the blocks of a place, and leaves a block's routes to its header", () => {
  const options = { gradeOf: () => undefined, onOpen: () => undefined, types: new Map() }
  const link = (key: string) => ({ key, kind: 'area' as const, name: key })
  const area = { areas: [link('a'), link('b')], blocks: [], kind: 'area', routes: [] } as unknown as Details
  const sector = { areas: [], blocks: [link('c')], kind: 'sector', routes: [] } as unknown as Details
  const route: RouteLink = { id: 1, kind: 'route', name: 'Karma', rating: 0 }
  const block = { areas: [], blocks: [], kind: 'block', routes: [route] } as unknown as Details
  expect(insideOf(area, options)?.count).toBe('2 areas')
  expect(insideOf(sector, options)?.count).toBe('1 blocks')
  expect(insideOf(block, options)?.count).toBeUndefined()
})
