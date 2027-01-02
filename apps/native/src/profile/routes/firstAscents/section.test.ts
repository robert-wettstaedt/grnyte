import { expect, it } from 'vitest'
import type { RouteRow } from '../routes'
import { pendingOf, placeLine, shownOf } from './section'

const READ = { failed: false, settled: true, shown: 2 }
const reads = (reads: Partial<Parameters<typeof shownOf>[0]> = {}) =>
  shownOf({ before: 'none', list: 'rows', rows: READ, whole: true, ...reads })

it('shows the routes of a whole logbook, also while they are on their way', () => {
  expect(reads()).toBe('routes')
  expect(reads({ rows: { failed: false, settled: false, shown: 0 } })).toBe('routes')
})

it('shows nothing before the logbook is whole', () => {
  expect(reads({ whole: false })).toBe('none')
  expect(reads({ before: 'failed', list: 'failed', whole: false })).toBe('none')
})

it('shows nothing without first ascents, or while they may still come', () => {
  expect(reads({ list: 'empty' })).toBe('none')
  expect(reads({ list: 'notDownloaded' })).toBe('none')
  expect(reads({ list: 'loading' })).toBe('none')
})

it('shows nothing once every route is gone', () => {
  expect(reads({ rows: { failed: false, settled: true, shown: 0 } })).toBe('none')
})

it('says that a read failed, unless rows still show', () => {
  expect(reads({ list: 'failed' })).toBe('failed')
  expect(reads({ rows: { failed: true, settled: true, shown: 0 } })).toBe('failed')
  expect(reads({ rows: { failed: true, settled: true, shown: 1 } })).toBe('routes')
})

it('keeps saying so while either read runs again', () => {
  expect(reads({ before: 'failed', list: 'loading' })).toBe('failed')
  expect(reads({ before: 'failed', rows: { failed: false, settled: false, shown: 0 } })).toBe('failed')
  expect(reads({ before: 'failed' })).toBe('routes')
  expect(reads({ before: 'failed', list: 'empty' })).toBe('none')
})

it('holds the invitation back until the first ascents are read, but not on a retry', () => {
  expect(pendingOf({ before: 'none', list: 'loading', logbook: 'empty' })).toBe(true)
  expect(pendingOf({ before: 'failed', list: 'loading', logbook: 'empty' })).toBe(false)
  expect(pendingOf({ before: 'none', list: 'rows', logbook: 'empty' })).toBe(false)
  expect(pendingOf({ before: 'none', list: 'loading', logbook: 'rows' })).toBe(false)
})

const route = (id: number, places: string[]): RouteRow => ({
  gradeFk: 19,
  id,
  name: 'Karma',
  places,
  rating: 2,
  topo: null,
})

it('says where a route lies and its year', () => {
  const line = placeLine([
    { id: 1, year: 2024 },
    { id: 2, year: null },
  ])
  expect(line(route(1, ['North Forest', 'Block 4']))).toBe('North Forest, Block 4 · 2024')
  expect(line(route(2, ['North Forest', 'Block 4']))).toBe('North Forest, Block 4')
  // Every route lies in a block: without one, it is on its way.
  expect(line(route(1, []))).toBeNull()
})
