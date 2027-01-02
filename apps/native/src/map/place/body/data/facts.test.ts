import { expect, test } from 'vitest'
import type { Details, PlaceLink } from './details'
import { coordinates, facts } from './facts'

const place: Details = {
  areas: [],
  blocks: [],
  description: '',
  grades: new Map(),
  kind: 'sector',
  located: true,
  name: 'North',
  routeCount: 1,
  routes: [],
  typed: true,
}
const link: PlaceLink = { key: 'x', kind: 'area', name: 'x' }

test.each<[string, Partial<Details>]>([
  ['7 routes', { areas: [link, link], kind: 'area', routeCount: 7 }],
  ['1 route', { blocks: [link] }],
  ['1 route', { kind: 'block' }],
])('%s', (line, of) => {
  expect(facts('block-1', { ...place, ...of })).toBe(line)
})

test('a line to come while a place loads, and none once it is gone', () => {
  expect(facts('block-1', undefined)).toBeUndefined()
  expect(facts('block-1', null)).toBe('')
})

test('no line for a parking spot, from its loading on', () => {
  const spot = { lat: 50.5, long: 8.25 }
  expect(facts('parking-1', { ...place, kind: 'parking', spot })).toBe('')
  expect(facts('parking-1', undefined)).toBe('')
})

test.each([
  ['50.50000°N, 8.25000°E', { lat: 50.5, long: 8.25 }],
  ['33.90000°S, 18.42000°W', { lat: -33.9, long: -18.42 }],
])('a spot at %s', (words, spot) => {
  expect(coordinates(spot)).toBe(words)
})
