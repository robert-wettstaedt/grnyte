import { expect, it } from 'vitest'
import type { RouteRow } from '../routes/routes'
import { heldOf, sectionsOf, sessionsLine, type Shown } from './sections'

const project = (routeFk: number, sessions = 3) => ({ lastSession: 0, routeFk, sessions })
const row = (id: number) => ({ id }) as RouteRow
const shown = (...ids: number[]): Shown => ({ projects: ids.map((id) => project(id)), rows: ids.map(row) })

it('keeps the rows and their projects until the read for the next ones has ended', () => {
  const held = shown(1, 2)
  // What the read still has of the list before: only the route both share.
  const next = { projects: [project(3), project(2)], rows: [row(2)] }
  expect(heldOf(held, next, false)).toBe(held)
  expect(heldOf(held, next, true)).toBe(next)
})

it('takes the first ones at once, and the next after rows that were none', () => {
  const next = shown()
  expect(heldOf(undefined, next, false)).toBe(next)
  expect(heldOf(shown(), next, false)).toBe(next)
})

const list = (count: number, rows = count, settled = true) => ({
  projects: Array.from({ length: count }, (_, id) => project(id)),
  rows: Array.from({ length: rows }, (_, id) => row(id)),
  settled,
})

it('names the open projects first, and no list without a project', () => {
  expect(sectionsOf({ completed: list(2), open: list(3) })).toEqual(['open', 'completed'])
  expect(sectionsOf({ completed: list(2), open: list(0) })).toEqual(['completed'])
})

it('names a list whose routes are still read, and none whose read ended without a row', () => {
  expect(sectionsOf({ completed: list(2, 0, false), open: list(3, 0, true) })).toEqual(['completed'])
})

it('says the sessions of a route, and nothing of one that is not a project', () => {
  const line = sessionsLine([project(1, 1), project(2, 4)])
  expect(line({ id: 1 })).toBe('1 session')
  expect(line({ id: 2 })).toBe('4 sessions')
  expect(line({ id: 9 })).toBe('')
})
