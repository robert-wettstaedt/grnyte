import { expect, it } from 'vitest'
import { allOrNone, gone, isAll, pickedOf, stateOf, toggled } from './selection'

it('ticks a row, and unticks it on the second tap', () => {
  expect(toggled([], 7)).toEqual([7])
  expect(toggled([7, 9], 7)).toEqual([9])
})

it('keeps the order of the list, and drops a tick whose row has left', () => {
  expect(pickedOf([12, 9, 7], [7, 8, 9])).toEqual([7, 9])
})

it('is gone once every ticked row has left a list that was read', () => {
  expect(gone([7, 9], [8])).toBe(true)
  expect(gone([7, 9], [])).toBe(true)
  expect(gone([7, 9], [9])).toBe(false)
})

it('is not gone before a row is ticked, nor before the list is read', () => {
  expect(gone([], [8])).toBe(false)
  expect(gone([7], undefined)).toBe(false)
})

it('ticks every row, and none once all are ticked', () => {
  expect(allOrNone([9], [7, 8, 9])).toEqual([7, 8, 9])
  expect(allOrNone([9, 8, 7], [7, 8, 9])).toEqual([])
  expect(isAll([7], [7, 8])).toBe(false)
  expect(isAll([], [])).toBe(false)
})

it('shows the selection only in the list of its visit, and ends it once the ticked rows have left', () => {
  const selection = { ids: [9, 7], visit: 3 }
  expect(stateOf(selection, 3, [7, 8, 9])).toEqual({
    active: true,
    allTicked: false,
    ended: false,
    ids: [9, 7],
    picked: [7, 9],
  })
  expect(stateOf(selection, 4, [7, 8, 9])).toMatchObject({ active: false, ended: false, ids: [], picked: [] })
  expect(stateOf(selection, 3, [8])).toMatchObject({ active: false, ended: true, picked: [] })
  expect(stateOf(selection, 3, undefined)).toMatchObject({ active: true, picked: [] })
  expect(stateOf({ ids: [7, 8], visit: 3 }, 3, [7, 8]).allTicked).toBe(true)
  expect(stateOf(undefined, 3, [7]).active).toBe(false)
})
