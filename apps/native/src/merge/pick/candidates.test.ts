import { expect, it } from 'vitest'
import { m } from '../../paraglide/messages'
import { regionPlaces, type RegionPlaceRow } from '../../picker/region/places'
import { candidates, uuidOf } from './candidates'
import { regionRoutes } from './routes'

const row = (own: Partial<RegionPlaceRow> & Pick<RegionPlaceRow, 'nid'>): RegionPlaceRow => ({
  block: 0,
  id: `a${own.nid}`,
  name: `Area ${own.nid}`,
  order: null,
  parent: null,
  type: 'area',
  ...own,
})
const block = (nid: number, parent: number, name = `Boulder ${nid}`) =>
  row({ block: 1, id: `b${nid}`, name, nid, order: nid, parent, type: null })

const places = regionPlaces([
  row({ name: 'Valley', nid: 1 }),
  row({ name: 'Moss Wall', nid: 2, parent: 1, type: 'sector' }),
  row({ name: 'Moss Wall West', nid: 3, parent: 1, type: 'sector' }),
  row({ name: 'Hollow', nid: 4, parent: 1 }),
  row({ name: 'Inner hollow', nid: 5, parent: 4 }),
  row({ name: 'Innermost', nid: 6, parent: 5 }),
  row({ name: 'Bare', nid: 7, parent: 1, type: null }),
  // The number of an area, too.
  block(2, 2),
  block(3, 2),
  block(4, 3, 'Boulder far'),
])
const routes = regionRoutes(
  [
    { block: 2, id: 'r1', name: 'Kante', nid: 1 },
    { block: 3, id: 'r2', name: 'Linke Kante', nid: 2 },
    { block: 4, id: 'r3', name: 'Kante far', nid: 3 },
    { block: 2, id: 'r4', name: null, nid: -4 },
  ],
  places,
)
const of = (kind: 'areas' | 'blocks' | 'routes', id: number, parentId: null | number) => ({
  kind,
  places,
  routes,
  source: { id, parentId },
})
const list = (region: ReturnType<typeof of>, query = '') => candidates(region, query, 'en')
const ids = (items: { id: number }[]) => items.map(({ id }) => id)

it('lists the other blocks of the sector, and no area with the same number', () => {
  const { items, pinned } = list(of('blocks', 2, 2))
  expect(pinned).toMatchObject([{ crumbs: undefined, id: 3, kind: 'block' }])
  expect(items).toEqual([])
})

it("lists the routes of the whole sector, each with its block, and not the next sector's", () => {
  const { pinned } = list(of('routes', 1, 2))
  expect(ids(pinned)).toEqual([2, -4])
  expect(pinned[0].crumbs).toEqual(['Boulder 3'])
})

it('searches the whole region without the source', () => {
  const { items, pinned } = list(of('routes', 1, 2), ' kante ')
  expect(ids(items)).toEqual([3, 2])
  expect(pinned).toEqual([])
  expect(ids(list(of('blocks', 2, 2), 'far').items)).toEqual([4])
})

it('says of an area inside the source that it lies there', () => {
  const { items } = list(of('areas', 4, 1), 'inner')
  expect(items.map(({ id, reason }) => [id, reason])).toEqual([
    [5, m.merges_reasonInside()],
    [6, m.merges_reasonInside()],
  ])
})

it('says why an area with areas and one with blocks do not go together', () => {
  const reasons = Object.fromEntries(list(of('areas', 2, 1)).pinned.map(({ id, reason }) => [id, reason]))
  expect(reasons).toEqual({ 3: undefined, 4: m.merges_reasonMixed(), 7: undefined })
})

it('takes an area that holds nothing but the source for an empty one', () => {
  const sector = regionPlaces([row({ nid: 1 }), row({ nid: 2, parent: 1, type: 'sector' })])
  const { items } = candidates({ kind: 'areas', places: sector, routes: [], source: { id: 2, parentId: 1 } }, '1', 'en')
  expect(items).toMatchObject([{ id: 1, reason: undefined }])
})

it('names a picked row by its uuid, also where an area has the same number', () => {
  expect(uuidOf(of('blocks', 3, 2), 2)).toBe('b2')
  expect(uuidOf(of('areas', 3, 1), 2)).toBe('a2')
  expect(uuidOf(of('routes', 1, 2), -4)).toBe('r4')
})
