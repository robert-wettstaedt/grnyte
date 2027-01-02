import { expect, it, vi } from 'vitest'
import type { Details, RouteLink } from '../body/data/details'
import { heldOf, insideOf } from './inside'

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

const sectorOf = (...ids: number[]) =>
  ({
    areas: [],
    blocks: ids.map((id) => ({ key: `block-${id}`, kind: 'block', name: `${id}` })),
    kind: 'sector',
    routes: [],
  }) as unknown as Details

it('ticks a row instead of opening it while its list is in select mode', () => {
  const onOpen = vi.fn()
  const selection = { active: true, longPress: true, picked: [9], start: vi.fn(), toggle: vi.fn() }
  const links = insideOf(sectorOf(7, 9), { gradeOf: () => undefined, onOpen, selection, types: new Map() })?.links
  expect(links?.map(({ selected }) => selected)).toEqual([false, true])
  links?.[0].onPress()
  expect(selection.toggle).toHaveBeenCalledWith(7)
  links?.[1].onLongPress?.()
  expect(selection.toggle).toHaveBeenLastCalledWith(9)
  expect(onOpen).not.toHaveBeenCalled()
})

it('starts selecting with the row of a long press, only where the system has one and the person may edit', () => {
  const options = { gradeOf: () => undefined, onOpen: vi.fn(), types: new Map() }
  const selection = { active: false, longPress: true, picked: [], start: vi.fn(), toggle: vi.fn() }
  const [row] = insideOf(sectorOf(7), { ...options, selection })?.links ?? []
  expect(row.selected).toBeNull()
  row.onLongPress?.()
  expect(selection.start).toHaveBeenCalledWith(7)
  row.onPress()
  expect(options.onOpen).toHaveBeenCalled()
  expect(
    insideOf(sectorOf(7), { ...options, selection: { ...selection, longPress: false } })?.links[0].onLongPress,
  ).toBeUndefined()
  expect(insideOf(sectorOf(7), options)?.links[0].onLongPress).toBeUndefined()
})

it('names the rows of a place as the move page does', () => {
  const route: RouteLink = { id: 4, kind: 'route', name: 'Karma', rating: 0 }
  expect(heldOf({ areas: [], blocks: [], kind: 'block', routes: [route] } as unknown as Details)).toEqual({
    folder: 'routes',
    ids: [4],
  })
  expect(heldOf(sectorOf(7, 9))).toEqual({ folder: 'blocks', ids: [7, 9] })
  const area = { areas: [{ key: 'area-3' }], blocks: [], kind: 'area', routes: [] } as unknown as Details
  expect(heldOf(area)).toEqual({ folder: 'areas', ids: [3] })
})
