import { expect, test } from 'vitest'
import type { Details } from './details'
import { facts } from './facts'

const place: Details = {
  areas: [],
  blocks: [],
  kind: 'sector',
  located: true,
  name: 'North',
  routeCount: 1,
  routes: [],
}
const link = { key: 'x', name: 'x' }

test.each<[string, Partial<Details>]>([
  ['7 routes', { areas: [link, link], kind: 'area', routeCount: 7 }],
  ['1 route', { blocks: [link] }],
  ['1 route', { kind: 'block' }],
  ['50.50000°N, 8.25000°E', { kind: 'parking', spot: { lat: 50.5, long: 8.25 } }],
  ['33.90000°S, 18.42000°W', { kind: 'parking', spot: { lat: -33.9, long: -18.42 } }],
  ['', { kind: 'parking' }],
])('%s', (line, of) => {
  expect(facts({ ...place, ...of })).toBe(line)
})
