import { insertSpots } from '@grnyte/shared/topo/editor/marks'
import { convertPathToPoints } from '@grnyte/shared/topo/path'
import { expect, test } from 'vitest'
import { drawingOf } from '../../../drawing/draw'
import { grabbed, targetsOf, type Targets } from './targets'

const targets: Targets = {
  line: [
    { x: 0, y: 100 },
    { x: 0, y: -100 },
  ],
  placing: false,
  points: [
    { id: 'start', x: 0, y: 100 },
    { id: 'top', x: 0, y: -100 },
  ],
  spots: [{ afterId: 'start', at: { x: 0.5, y: 0.5 }, x: 0, y: 0 }],
}
const at = (x: number, y: number, scale = 1, more: Partial<Targets> = {}) =>
  grabbed({ ...targets, ...more }, { x, y }, scale)

test('a point is taken within a finger of it, and no further', () => {
  expect(at(20, 100)).toEqual({ id: 'start', kind: 'point' })
  expect(at(24, 100)).toBeUndefined()
})

test('a + is taken with the place its point gets', () => {
  expect(at(15, 5)).toEqual({ afterId: 'start', kind: 'insert', x: 0.5, y: 0.5 })
})

test('of a point and a + the nearer one is taken, and the + where both are as near', () => {
  const near = { points: [{ id: 'near', x: 0, y: 20 }] }
  expect(at(0, 14, 1, near)).toEqual({ id: 'near', kind: 'point' })
  expect(at(0, 6, 1, near)).toMatchObject({ kind: 'insert' })
  expect(at(0, 10, 1, near)).toMatchObject({ kind: 'insert' })
})

test('the line is taken beside its points, and takes less than they do', () => {
  expect(at(10, 50)).toEqual({ kind: 'line' })
  expect(at(14, 50)).toBeUndefined()
  // Past its end.
  expect(at(0, 130)).toBeUndefined()
})

test('a finger stays as wide on the screen while the photo is enlarged', () => {
  expect(at(20, 100, 2)).toBeUndefined()
  expect(at(10, 50, 2)).toBeUndefined()
  // A photo that is drawn at half its size.
  expect(at(40, 100, 0.5)).toEqual({ id: 'start', kind: 'point' })
})

test('while a kind is on, every finger places', () => {
  expect(at(0, 100, 1, { placing: true })).toEqual({ kind: 'place' })
  expect(at(300, 300, 1, { placing: true })).toEqual({ kind: 'place' })
})

test('points, + and line lie where they are drawn, counted from the middle of the photo', () => {
  const points = convertPathToPoints('M0.5,1 L0.5,0 Z')
  // A photo of 4000 by 2000 pixels, 400 dp wide, in a taller box.
  const drawing = drawingOf(
    [{ gradeFk: undefined, id: 1, points, topType: 'top' }],
    { height: 2000, width: 4000 },
    { height: 900, width: 400 },
  )
  const { line, points: handles, spots } = targetsOf(drawing, drawing.lines[0], points, insertSpots(points), false)
  expect(handles).toMatchObject([
    { x: 0, y: 100 },
    { x: 0, y: -100 },
  ])
  expect(spots).toMatchObject([{ at: { x: 0.5, y: 0.5 }, x: 0, y: 0 }])
  expect([line[0], line.at(-1)]).toEqual([
    { x: 0, y: 100 },
    { x: 0, y: -100 },
  ])
})
