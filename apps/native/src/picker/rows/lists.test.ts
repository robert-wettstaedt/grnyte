import { expect, test } from 'vitest'
import type { PickerItem } from '../item'
import { keysOf, listsOf } from './lists'
import { placedFor } from './placed'

const sector = (id: number, title: string): PickerItem => ({ id, kind: 'sector', title })
const BIRCH = sector(1, 'Birch Wall')
const MOSS = sector(2, 'Moss Wall')
const OAK = sector(3, 'Oak Wall')

const titles = (list: readonly PickerItem[]) => list.map(({ title }) => title)

test('a row listed first that arrives later follows the ones that show, wherever it sorts', () => {
  const shown = placedFor(undefined, 'level', keysOf([MOSS], []))
  const then = placedFor(shown, 'level', keysOf([BIRCH, MOSS], []))
  expect(titles(listsOf(then, [BIRCH, MOSS], []).pinned)).toEqual(['Moss Wall', 'Birch Wall'])
})

test('each list keeps its own rows, in one placed order', () => {
  const shown = placedFor(undefined, 'level', keysOf([MOSS], [OAK]))
  const then = placedFor(shown, 'level', keysOf([MOSS], [BIRCH, OAK]))
  const lists = listsOf(then, [MOSS], [BIRCH, OAK])
  expect(titles(lists.pinned)).toEqual(['Moss Wall'])
  expect(titles(lists.rest)).toEqual(['Oak Wall', 'Birch Wall'])
})

test('a row in both lists stands once, with the ones listed first', () => {
  const placed = placedFor(undefined, 'level', keysOf([MOSS], [MOSS, OAK]))
  const lists = listsOf(placed, [MOSS], [MOSS, OAK])
  expect(titles(lists.pinned)).toEqual(['Moss Wall'])
  expect(titles(lists.rest)).toEqual(['Oak Wall'])
})
