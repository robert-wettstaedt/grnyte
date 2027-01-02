import { expect, test } from 'vitest'
import type { PickerItem } from '../item'
import { cellsOf, loadingCells } from './cells'

const area = (id: number): PickerItem => ({ id, kind: 'area', title: `Area ${id}` })
const shape = (cells: ReturnType<typeof cellsOf>) =>
  cells.map((cell) => (cell.type === 'heading' ? cell.title : [cell.item?.id, cell.first, cell.last]))

test('rows without any listed first stand as one group without a heading', () => {
  expect(shape(cellsOf({ pinned: [], pinnedLabel: 'Next to it', rest: [area(1), area(2), area(3)] }))).toEqual([
    [1, true, false],
    [2, false, false],
    [3, false, true],
  ])
})

test('rows listed first stand under their heading, the others as a group of their own', () => {
  const cells = cellsOf({ pinned: [area(1), area(2)], pinnedLabel: 'Next to it', rest: [area(3)] })
  expect(shape(cells)).toEqual(['Next to it', [1, true, false], [2, false, true], [3, true, true]])
  expect(cells.map((cell) => cell.type === 'row' && cell.apart)).toEqual([false, false, false, true])
})

test('a row in both lists stands once, with the first group', () => {
  expect(shape(cellsOf({ pinned: [area(1)], pinnedLabel: 'Next to it', rest: [area(1), area(2)] }))).toEqual([
    'Next to it',
    [1, true, true],
    [2, true, true],
  ])
})

test('an area and a block with the same id are two rows', () => {
  const block: PickerItem = { id: 1, kind: 'block', title: 'Block 1' }
  const cells = cellsOf({ pinned: [], rest: [area(1), block] })
  expect(cells).toHaveLength(2)
  expect(new Set(cells.map(({ key }) => key)).size).toBe(2)
})

test('rows listed first without a heading still stand first', () => {
  expect(shape(cellsOf({ pinned: [area(1)], rest: [area(2)] }))).toEqual([
    [1, true, true],
    [2, true, true],
  ])
})

test('loading rows are one group of rows without an item', () => {
  expect(shape(loadingCells(3))).toEqual([
    [undefined, true, false],
    [undefined, false, false],
    [undefined, false, true],
  ])
})
