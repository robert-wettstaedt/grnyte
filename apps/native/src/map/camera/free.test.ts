import { resolutionAt, toMercator } from '@grnyte/shared/geo/mercator'
import { expect, it } from 'vitest'
import { freeView } from './free'
import { createView, type Stop } from './view'

const DONE = () => undefined

function setup() {
  const stops: Stop[] = []
  const view = createView({ maxZoom: 23, move: (stop) => stops.push(stop) })
  view.resize([400, 800], [0, 0, 0, 0])
  view.animate({ center: [0, 0], zoom: 10 }, DONE)
  return { last: () => toMercator(stops[stops.length - 1].center as [number, number]), stops, view }
}

it('moves to the place itself where nothing covers the map', () => {
  const { last, view } = setup()
  freeView(view, [0, 0, 0, 0]).animate({ center: [500, 700] }, DONE)
  expect(last()[0]).toBeCloseTo(500, 3)
  expect(last()[1]).toBeCloseTo(700, 3)
})

it('puts the place in the middle of the free part: up from a sheet, right of a panel', () => {
  const { last, view } = setup()
  freeView(view, [0, 0, 400, 100]).animate({ center: [0, 0] }, DONE)
  // The map's centre goes half the covered points the other way.
  expect(last()[0]).toBeCloseTo(-50 * resolutionAt(10), 3)
  expect(last()[1]).toBeCloseTo(-200 * resolutionAt(10), 3)
})

it('shifts by the scale of the zoom it moves to', () => {
  const { last, view } = setup()
  freeView(view, [0, 0, 400, 0]).animate({ center: [0, 0], zoom: 12 }, DONE)
  expect(last()[1]).toBeCloseTo(-200 * resolutionAt(12), 3)
})

it('moves to the zoom given, closer or wider than the move asks', () => {
  const { stops, view } = setup()
  freeView(view, [0, 0, 0, 0], 8).animate({ center: [0, 0], zoom: 15 }, DONE)
  expect(view.getZoom()).toBe(8)
  freeView(view, [0, 0, 0, 0], 12).animate({ center: [0, 0] }, DONE)
  expect(view.getZoom()).toBe(12)
  expect(stops).toHaveLength(3)
})
