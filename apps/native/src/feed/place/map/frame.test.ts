import { resolutionAt, toMercator } from '@grnyte/shared/geo/mercator'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { frameOf } from './frame'

const AT = { lat: 47.9959, long: 7.8522 }
/** So many metres of the map's own projection away, to the east and to the north. */
const beside = (east: number, north: number) => {
  const [x, y] = toMercator([AT.long, AT.lat])
  const degrees = 360 / resolutionAt(0) / 256
  const lat = (2 * Math.atan(Math.exp((y + north) / 6378137)) - Math.PI / 2) * (180 / Math.PI)
  return { lat, long: (x + east) * degrees }
}

// The view times the end of a move.
beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

test('one point lies in the middle, close up', () => {
  const { center, spots, zoom } = frameOf([AT], 300, 120)
  expect(zoom).toBe(15)
  expect(center[0]).toBeCloseTo(AT.long)
  expect(center[1]).toBeCloseTo(AT.lat)
  expect(spots).toEqual([{ x: 150, y: 60 }])
})

test('two on one spot are framed as one', () => {
  expect(frameOf([AT, AT], 300, 120)).toMatchObject({
    spots: [
      { x: 150, y: 60 },
      { x: 150, y: 60 },
    ],
    zoom: 15,
  })
})

test('two points reach the free edge, which is 30 % of the height on every side', () => {
  const [left, right] = frameOf([AT, beside(200, 0)], 300, 120).spots
  expect(left.x).toBeCloseTo(36)
  expect(right.x).toBeCloseTo(264)
  expect(left.y).toBeCloseTo(60)

  const [below, above] = frameOf([AT, beside(0, 200)], 300, 120).spots
  expect(below.y).toBeCloseTo(84)
  expect(above.y).toBeCloseTo(36)
  expect(above.x).toBeCloseTo(150)
})

test('two a metre apart stop where the tiles end', () => {
  const { spots, zoom } = frameOf([AT, beside(1, 0)], 300, 120)
  expect(zoom).toBe(18)
  expect(spots[1].x - spots[0].x).toBeCloseTo(1 / resolutionAt(19))
})

test('two too far apart for the map lie where its smallest zoom has them', () => {
  const { spots, zoom } = frameOf([{ lat: 0, long: 0 }, AT], 300, 120)
  expect(zoom).toBe(0)
  expect(spots[0].y - spots[1].y).toBeCloseTo(toMercator([AT.long, AT.lat])[1] / resolutionAt(1))
})

test('the order of the points does not move the picture', () => {
  const other = beside(170, -90)
  const { center, zoom } = frameOf([AT, other], 300, 120)
  expect(frameOf([other, AT], 300, 120)).toMatchObject({ center, zoom })
})

test('edges of their own stay free', () => {
  const [below, above] = frameOf([AT, beside(0, 200)], 300, 144, [38, 75, 56, 75]).spots
  expect(above.y).toBeCloseTo(38)
  expect(below.y).toBeCloseTo(88)
  const [left, right] = frameOf([AT, beside(200, 0)], 300, 144, [38, 75, 56, 75]).spots
  expect(left.x).toBeCloseTo(75)
  expect(right.x).toBeCloseTo(225)
  expect(left.y).toBeCloseTo(63)
})
