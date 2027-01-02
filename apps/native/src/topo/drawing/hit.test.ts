import { convertPathToPoints } from '@grnyte/shared/topo/path'
import { expect, test } from 'vitest'
import { drawingOf, type LineInput } from './draw'
import { lineAt, tapped, tappedAt } from './hit'

const line = (id: number, path: string, number?: number): LineInput => ({
  gradeFk: undefined,
  id,
  number,
  points: convertPathToPoints(path),
  topType: 'top',
})
// One unit a dp. Lines 1 and 2 share their start; 3 stands alone, and bends.
const drawing = drawingOf(
  [line(1, 'M0.2,0.8 L0.2,0.2 Z', 1), line(2, 'M0.2,0.8 L0.5,0.2 Z'), line(3, 'M0.8,0.8 L0.9,0.5 L0.8,0.2 Z', 3)],
  { height: 1000, width: 1000 },
  { height: 1000, width: 1000 },
)
const tap = (x: number, y: number, marked?: number, reach = 22) => tapped(drawing, { x, y }, reach, marked)

test('a tap on a line marks it, a second one clears it', () => {
  expect(tap(200, 500)).toBe(1)
  expect(tap(200, 500, 1)).toBeUndefined()
  expect(tap(200, 500, 3)).toBe(1)
})

test('a tap within reach counts, one beside it changes nothing', () => {
  expect(tap(180, 500)).toBe(1)
  expect(tap(120, 500)).toBeUndefined()
  expect(tap(120, 500, 3)).toBe(3)
})

test('the bend of a curve is hit where it is drawn, not on the straight between its points', () => {
  // The line bulges to x 900 and past it at half height.
  expect(tap(905, 500)).toBe(3)
  expect(tap(850, 350, undefined, 5)).toBeUndefined()
})

test('between two lines the nearer one is taken', () => {
  // Near their shared start both are within reach: at y 700 line 1 is at x 200 and line 2 near x 250.
  expect(tap(215, 700, undefined, 40)).toBe(1)
  expect(tap(240, 700, undefined, 40)).toBe(2)
})

test('a number is a target as large as its disc', () => {
  expect(drawing.lines[2].badge).toMatchObject({ x: 800, y: 848 })
  expect(tap(800, 880)).toBe(3)
})

test('a shared start hold steps through its lines and then clears', () => {
  expect(tap(200, 800)).toBe(1)
  expect(tap(200, 800, 1)).toBe(2)
  expect(tap(200, 800, 2)).toBeUndefined()
  // Beside its middle it is still the hold, not the line through it.
  expect(tap(210, 805, 1)).toBe(2)
  // Another line was marked: the hold starts with its first.
  expect(tap(200, 800, 3)).toBe(1)
})

test('zoomed in, the reach is smaller on the photo', () => {
  expect(tap(180, 500, undefined, 22 / 4)).toBeUndefined()
  expect(tap(203, 500, undefined, 22 / 4)).toBe(1)
})

test('a tap is taken from the middle of the photo, with the reach of the zoom', () => {
  expect(tappedAt(drawing, { x: -300, y: 0 }, 1, undefined)).toBe(1)
  expect(tappedAt(drawing, { x: -320, y: 0 }, 1, undefined)).toBe(1)
  expect(tappedAt(drawing, { x: -320, y: 0 }, 4, undefined)).toBeUndefined()
  // On a photo shown at half its space, a dp is two units.
  const half = drawingOf([line(1, 'M0.2,0.8 L0.2,0.2 Z')], { height: 1000, width: 1000 }, { height: 500, width: 500 })
  expect(tappedAt(half, { x: -150, y: 0 }, 1, undefined)).toBe(1)
  expect(tappedAt(half, { x: -150 + 30, y: 0 }, 1, undefined)).toBeUndefined()
})

test('before anything is drawn a tap changes nothing', () => {
  expect(tappedAt(undefined, { x: 0, y: 0 }, 1, 3)).toBe(3)
})

test('of two start holds within reach the nearer one is taken', () => {
  const near = drawingOf(
    [line(1, 'M0.2,0.8 L0.2,0.2 Z'), line(2, 'M0.215,0.8 L0.4,0.2 Z')],
    { height: 1000, width: 1000 },
    { height: 1000, width: 1000 },
  )
  expect(tapped(near, { x: 216, y: 800 }, 22, undefined)).toBe(2)
  expect(tapped(near, { x: 199, y: 800 }, 22, undefined)).toBe(1)
})

test('a tap means the nearest line whether it is marked or not, and nothing on the bare photo', () => {
  // From the middle of the photo.
  expect(lineAt(drawing, { x: -300, y: 0 }, 1)).toBe(1)
  expect(lineAt(drawing, { x: 0, y: 300 }, 1)).toBeUndefined()
  expect(lineAt(drawing, { x: -285, y: 0 }, 1)).toBe(1)
  // Enlarged twice, the same finger reaches half as far into the photo.
  expect(lineAt(drawing, { x: -285, y: 0 }, 2)).toBeUndefined()
})

test('where a line was before takes no tap', () => {
  const size = { height: 1000, width: 1000 }
  const before = { ...line(-1, 'M0.2,0.8 L0.2,0.2 Z'), ghost: true }
  expect(lineAt(drawingOf([before], size, size), { x: -300, y: 0 }, 1)).toBeUndefined()
})
