import { expect, it } from 'vitest'
import type { Located } from '../../map/markers/places/places'
import {
  added,
  cleared,
  encoded,
  fromSpot,
  metresOf,
  minutesOf,
  parkingArgs,
  pathStart,
  undone,
  type Point,
} from './path'

const SPOT = { lat: 47, long: 11 }
/** 0.001 degrees of latitude are 111.19 m on a sphere of 6371 km. */
const STEP = 0.001
const PATH: Point[] = [
  [47, 11],
  [47 + STEP, 11],
  [47 + 2 * STEP, 11],
]

it('starts at the parking spot and keeps the points after its start when the spot moves', () => {
  expect(fromSpot([], SPOT)).toEqual([[47, 11]])
  expect(fromSpot(PATH, { lat: 46, long: 10 })).toEqual([[46, 10], PATH[1], PATH[2]])
})

it('adds a point at the end', () => {
  expect(added([[47, 11]], [47.001, 11])).toEqual([
    [47, 11],
    [47.001, 11],
  ])
})

it('refuses a point within a metre of the last one, and takes one two metres away', () => {
  const start: Point[] = [[47, 11]]
  // 0.000005 degrees of latitude are 0.56 m, 0.00002 are 2.2 m.
  expect(added(start, [47.000005, 11])).toBe(start)
  expect(added(start, [47.00002, 11])).toHaveLength(2)
})

it('takes the last point back, but never the parking spot', () => {
  expect(undone(PATH)).toEqual([PATH[0], PATH[1]])
  expect(undone([PATH[0]])).toEqual([PATH[0]])
})

it('clears every point but the parking spot', () => {
  expect(cleared(PATH)).toEqual([PATH[0]])
})

it('measures the path over all its points', () => {
  expect(metresOf([PATH[0]])).toBe(0)
  expect(metresOf(PATH)).toBeCloseTo(222.39, 1)
})

it('walks at 1.25 m/s and never takes less than a minute', () => {
  expect(minutesOf(10)).toBe(1)
  expect(minutesOf(222.39)).toBe(3)
  expect(minutesOf(750)).toBe(10)
})

it('encodes a path only from two points on', () => {
  expect(encoded([PATH[0]])).toBeUndefined()
  // The example of the polyline format's own documentation.
  expect(
    encoded([
      [38.5, -120.2],
      [40.7, -120.95],
      [43.252, -126.453],
    ]),
  ).toBe('_p~iF~ps|U_ulLnnqC_mqNvxq`@')
})

it('sends the spot as the form fields the write takes, with the path only when there is one', () => {
  expect(parkingArgs('uuid-1', [[47.5, -11.25]])).toEqual({ areaId: 'uuid-1', lat: '47.5', long: '-11.25' })
  expect(
    parkingArgs('uuid-1', [
      [38.5, -120.2],
      [40.7, -120.95],
    ]),
  ).toEqual({ areaId: 'uuid-1', lat: '38.5', long: '-120.2', path: '_p~iF~ps|U_ulLnnqC' })
})

const located = (id: number, area: number, lat: number, long: number): Located => ({
  areas: [{ id: area }],
  block: { areas: [], at: [long, lat], count: 0, estimated: false, grades: new Map(), id, name: '', regionFk: 1 },
  description: '',
  id,
  name: '',
})

it('opens the path page on the parking spot and the blocks of its sector', () => {
  const blocks = [located(1, 3, 47.01, 11.02), located(2, 3, 47.02, 11.01), located(3, 4, 48, 12)]
  expect(pathStart({ areaId: 3, located: blocks, spot: SPOT })).toEqual({
    extent: [expect.closeTo(47, 5), expect.closeTo(11, 5), expect.closeTo(47.02, 5), expect.closeTo(11.02, 5)],
  })
})

it('opens the path page on the parking spot alone when the sector has no block with a location', () => {
  expect(pathStart({ areaId: 3, located: [], spot: SPOT })).toEqual({ center: [47, 11], zoom: 17 })
})
