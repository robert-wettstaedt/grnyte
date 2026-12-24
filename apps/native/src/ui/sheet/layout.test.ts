import { expect, test } from 'vitest'
import { layoutOf, placed } from './layout'

test('a sheet upright, a card on a phone held sideways, a panel on a tablet', () => {
  expect(layoutOf({ height: 800, width: 400 })).toBe('sheet')
  expect(layoutOf({ height: 400, width: 800 })).toBe('card')
  expect(layoutOf({ height: 800, width: 1000 })).toBe('panel')
})

test('a low window too narrow for a picture beside the card keeps the sheet', () => {
  // A phone's split screen.
  expect(layoutOf({ height: 440, width: 412 })).toBe('sheet')
  expect(layoutOf({ height: 400, width: 603 })).toBe('sheet')
  expect(layoutOf({ height: 400, width: 604 })).toBe('card')
})

test('on a tablet the details stand where the picture shows larger', () => {
  const upright = { height: 1194, width: 834 }
  const sideways = { height: 834, width: 1194 }
  // A landscape photo gets the full width above a sheet, and the full height beside a panel.
  expect(layoutOf(upright, 4 / 3)).toBe('sheet')
  expect(layoutOf(sideways, 4 / 3)).toBe('panel')
  expect(layoutOf(sideways, 3 / 4)).toBe('panel')
  // Of unknown shape, as while it is read: the window decides.
  expect(layoutOf(upright)).toBe('panel')
})

test('a phone held sideways keeps its card for every picture', () => {
  expect(layoutOf({ height: 400, width: 800 }, 3)).toBe('card')
})

test('below a header the details start lower by what it adds to the top inset', () => {
  expect(placed({ height: 800, width: 400 }, 103, 59)).toEqual({ below: 44, surface: 'sheet' })
  expect(placed(undefined, undefined, 59)).toEqual({ below: 0, surface: undefined })
  expect(placed(undefined, 20, 59).below).toBe(0)
})
