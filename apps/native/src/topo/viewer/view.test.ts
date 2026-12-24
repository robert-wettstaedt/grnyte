import { convertPathToPoints } from '@grnyte/shared/topo/path'
import { expect, test } from 'vitest'
import type { Topo, TopoLine } from '../data/topoQuery'
import { lineOf, markedOf, pressed, routeOf, viewOf } from './view'

const line = (id: number, routeId: number, x: number): TopoLine => ({
  gradeFk: undefined,
  id,
  name: `Route ${routeId}`,
  points: convertPathToPoints(`M${x},0.8 L${x},0.2 Z`),
  routeId,
  topType: 'top',
})
// Route 7 stands right of route 8, and has a second line further right.
const LINES = [line(1, 7, 0.6), line(2, 8, 0.2), line(3, 7, 0.9)]
const topo = (id: number, more: Partial<Topo> = {}): Topo => ({
  height: 3000,
  id,
  lines: LINES,
  path: '/a.jpg',
  width: 4000,
  ...more,
})
const found = { block: 'Roof', topos: [topo(10), topo(11, { height: undefined, lines: [] })] }

test('routes once each, numbered from the left, and their lines with that number', () => {
  const view = viewOf(found, 10)
  expect(view.routes.map(({ id, number }) => ({ id, number }))).toEqual([
    { id: 8, number: 1 },
    { id: 7, number: 2 },
  ])
  expect(view.lines.map(({ id, number }) => ({ id, number }))).toEqual([
    { id: 1, number: 2 },
    { id: 2, number: 1 },
    { id: 3, number: 2 },
  ])
  expect(view.aspect).toBeCloseTo(4 / 3)
  expect(view.position).toEqual({ position: 1, total: 2 })
})

test('a topo without a stored size or lines', () => {
  const view = viewOf(found, 11)
  expect(view.aspect).toBeUndefined()
  expect(view.routes).toEqual([])
  expect(view.position).toEqual({ position: 2, total: 2 })
})

test('a topo that is gone, a block that is, and one still read', () => {
  expect(viewOf(found, 9)).toMatchObject({ lines: [], position: undefined, topo: undefined })
  expect(viewOf(found, 9).topos).toHaveLength(2)
  expect(viewOf(found, 9).facts).toBe('Roof')
  expect(viewOf(null, 10)).toMatchObject({ facts: '', position: undefined, topos: [] })
  expect(viewOf(undefined, 10)).toMatchObject({ facts: undefined, position: undefined, topos: [] })
})

test('a row stands for the first line of its route', () => {
  expect(lineOf(LINES, 7)).toBe(1)
  expect(lineOf(LINES, 9)).toBeUndefined()
  expect(lineOf(LINES, NaN)).toBeUndefined()
  expect(routeOf(LINES, 3)).toBe(7)
  expect(routeOf(LINES, undefined)).toBeUndefined()
})

test('a press on a row marks its line, and clears it when it was marked', () => {
  expect(pressed(LINES, 7, undefined)).toBe(1)
  expect(pressed(LINES, 7, 2)).toBe(1)
  expect(pressed(LINES, 7, 1)).toBeUndefined()
  // Its second line was marked, by a tap on the photo.
  expect(pressed(LINES, 7, 3)).toBeUndefined()
})

test('the route the page opened for is marked until something is chosen, lines that come later included', () => {
  expect(markedOf([], 7, undefined)).toBeUndefined()
  expect(markedOf(LINES, 7, undefined)).toBe(1)
  expect(markedOf(LINES, 7, { line: 2 })).toBe(2)
  expect(markedOf(LINES, 7, { line: undefined })).toBeUndefined()
})

test('a marked line that is gone marks nothing', () => {
  expect(markedOf([LINES[0]], undefined, { line: 2 })).toBeUndefined()
})

test('routes that start at one place are numbered by their id, whichever was drawn first', () => {
  const lines = [line(1, 20, 0.5), line(2, 10, 0.5)]
  expect(viewOf({ block: 'Roof', topos: [topo(10, { lines })] }, 10).routes.map(({ id }) => id)).toEqual([10, 20])
})

test('the routes are listed while the topo is read and once it is there, not for one that is missing', () => {
  expect(viewOf(undefined, 10).listed).toBe(true)
  expect(viewOf({ block: 'Roof', topos: [topo(10, { lines: [] })] }, 10).listed).toBe(true)
  expect(viewOf({ block: 'Roof', topos: [topo(10, { lines: [] })] }, 11).listed).toBe(false)
  expect(viewOf(null, 10).listed).toBe(false)
})
