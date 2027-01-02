import { expect, it } from 'vitest'
import { keyOf } from '../picker/item'
import { regionPlaces, type RegionPlaceRow } from '../picker/region/places'
import { firstLevel, itemsOf, pathOf, placeBy, targetOf, type Moving } from './rules'

const area = (nid: number, name: string, parent: null | number, type: RegionPlaceRow['type']) =>
  ({ block: 0, id: `a${nid}`, name, nid, order: null, parent, type }) as const
const block = (nid: number, name: string, parent: number, order = 0) =>
  ({ block: 1, id: `b${nid}`, name, nid, order, parent, type: null }) as const

// Valley (1) > Side valley (2) > North (4, sector), Empty (5); Valley > South (6, sector); Far (7).
const PLACES = regionPlaces([
  area(1, 'Valley', null, 'area'),
  area(2, 'Side valley', 1, 'area'),
  area(4, 'North', 2, 'sector'),
  area(5, 'Empty', 2, null),
  area(6, 'South', 1, 'sector'),
  area(7, 'Far', null, 'area'),
  // The same number as its sector.
  block(4, 'Slab', 4),
  block(9, 'Roof', 4, 1),
  block(10, 'South roof', 6),
])
const EDIT = [{ permissions: ['region.edit'], regionFk: 1 }]
const READ = [{ permissions: ['region.read'], regionFk: 1 }]

const moving = (kind: Moving['kind'], id: number, parentId: null | number, ...more: number[]): Moving => ({
  ids: [id, ...more],
  kind,
  name: 'It',
  parentId,
  regionFk: 1,
  uuids: [],
})
const SIDE = moving('area', 2, 1)
const SLAB = moving('block', 4, 4)
const ROUTE = moving('route', 70, 4)

const at = (key?: string) => (key == null ? undefined : placeBy(PLACES, key))
const rows = (what: Moving, key?: string, query = '', access = EDIT) =>
  itemsOf({ access, at: at(key), moving: what, places: PLACES }, query, 'en').map((item) => [
    keyOf(item),
    item.info ? 'info' : (item.reason ?? (item.openable ? 'opens' : 'nothing')),
  ])
const target = (what: Moving, key?: string, query = '', access = EDIT) => {
  const found = targetOf({ access, at: at(key), moving: what }, query, 'Nordwald')
  return 'hint' in found ? found.hint : found
}

it.each([
  ['an area in its parent', SIDE, 'area-1'],
  ['a top-level area at the region', moving('area', 7, null), undefined],
  ['a block above its sector', SLAB, 'area-2'],
  ['a route in the sector of its block', ROUTE, 'area-4'],
])('opens %s', (_what, what, level) => expect(firstLevel(what, PLACES)).toBe(level))

it('offers an area no sector, not itself and nothing in it', () => {
  expect(rows(SIDE, 'area-1')).toEqual([
    ['area-2', 'Can’t go inside itself'],
    ['area-6', 'A sector can’t hold areas'],
  ])
  expect(rows(SIDE, undefined, 'empty')).toEqual([['area-5', 'Can’t go inside itself']])
})

it('shows a block the blocks of a sector to read, and its own sector as where it is', () => {
  expect(rows(SLAB, 'area-2')).toEqual([
    ['area-5', 'opens'],
    ['area-4', 'It’s already here'],
  ])
  expect(rows(SLAB, 'area-6')).toEqual([['block-10', 'info']])
})

it('opens blocks for a route, except its own', () => {
  expect(rows(ROUTE, 'area-4')).toEqual([
    ['block-4', 'It’s already here'],
    ['block-9', 'opens'],
  ])
})

it('searches blocks for a route and areas for anything else, and says where they lie', () => {
  expect(rows(ROUTE, undefined, 'south')).toEqual([['block-10', 'opens']])
  expect(rows(SLAB, undefined, 'south')).toEqual([['area-6', 'opens']])
  const [found] = itemsOf({ access: EDIT, at: undefined, moving: SLAB, places: PLACES }, 'south', 'en')
  expect(found.crumbs).toEqual(['Valley'])
})

it('takes away what the reader may not edit', () => {
  expect(rows(SLAB, 'area-1', '', READ)).toEqual([
    ['area-2', 'opens'],
    ['area-6', 'You can’t add to this one'],
  ])
  expect(target(SLAB, 'area-6', '', READ)).toBe('You can’t add to this one')
})

it('names the open place as the destination', () => {
  expect(target(SIDE, 'area-7')).toEqual({ id: 7, label: 'Move to Far', name: 'Far' })
  expect(target(SIDE)).toEqual({ id: null, label: 'Move to the top level', name: 'Nordwald' })
  expect(target(SLAB, 'area-6')).toEqual({ id: 6, label: 'Move to South', name: 'South' })
  expect(target(SLAB, 'area-5')).toEqual({ id: 5, label: 'Move to Empty', name: 'Empty' })
  expect(target(ROUTE, 'block-9')).toEqual({ id: 9, label: 'Move to Roof', name: 'Roof' })
})

it.each([
  ['a block at the region', SLAB, undefined, '', 'Open a sector first'],
  ['a block in an area of areas', SLAB, 'area-1', '', 'Open a sector first'],
  ['a route in a sector', ROUTE, 'area-4', '', 'Open a block first'],
  ['an area where it is', SIDE, 'area-1', '', 'It’s already here'],
  ['a top-level area at the region', moving('area', 7, null), undefined, '', 'It’s already here'],
  ['a search', SIDE, 'area-7', 'far', 'Open a result first'],
])('says what to do for %s', (_what, what, key, query, hint) => expect(target(what, key, query)).toBe(hint))

it('names the way down to the open place', () => {
  expect(pathOf('Nordwald', at('block-9')).map(({ label }) => label)).toEqual([
    'Nordwald',
    'Valley',
    'Side valley',
    'North',
    'Roof',
  ])
})

it('rules out every area that moves, and what lies in either', () => {
  const both = moving('area', 2, 1, 6)
  expect(rows(both, 'area-1')).toEqual([
    ['area-2', 'Can’t go inside itself'],
    ['area-6', 'Can’t go inside itself'],
  ])
  expect(rows(both, undefined, 'north')).toEqual([['area-4', 'Can’t go inside itself']])
})
