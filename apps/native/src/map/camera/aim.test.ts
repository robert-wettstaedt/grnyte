import { toMercator } from '@grnyte/shared/geo/mercator'
import { createCamera, type MapCameraClaim } from '@grnyte/shared/map/camera'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { aimAt, picksSpot } from './aim'
import { createView } from './view'

const HERE = { accuracy: 12, approximate: false, at: [10, 50] as [number, number] }
const ROUGH = { ...HERE, accuracy: 2000, approximate: true }
const START: MapCameraClaim = { key: 'start', kind: 'reader' }

function setup() {
  const view = createView({ maxZoom: 23, move: () => undefined })
  view.resize([400, 800], [0, 0, 0, 0])
  const camera = createCamera(15)
  camera.claim(START)
  camera.applyFocus(view, { center: [50, 10], zoom: 12.5 }, START)
  return { camera, view }
}

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

it('has a tapped spot in the middle at once, at the zoom the reader has', () => {
  const { camera, view } = setup()
  aimAt(camera, view, [10.01, 50.02])
  expect(view.getCenter()).toEqual(toMercator([10.01, 50.02]))
  expect(view.getZoom()).toBe(12.5)
})

it('stops following: the next position leaves the tapped spot in the middle', () => {
  const { camera, view } = setup()
  camera.locatePressed(view, toMercator([10, 50]))
  aimAt(camera, view, [10.01, 50.02])
  expect(camera.followFix(view, toMercator([10.001, 50]))).toBe(false)
  expect(view.getCenter()).toEqual(toMercator([10.01, 50.02]))
})

it.each([
  { byHand: true, following: false, picks: true, position: undefined, what: 'a hand moves the map' },
  { byHand: false, following: true, picks: true, position: HERE, what: 'the map follows a position' },
  { byHand: false, following: true, picks: false, position: undefined, what: 'the position is still to come' },
  { byHand: false, following: false, picks: false, position: HERE, what: 'the map goes to its start' },
  { byHand: false, following: true, picks: false, position: { ...HERE, stale: true }, what: 'the position is old' },
  // Android hands those out once in ten minutes.
  {
    byHand: false,
    following: true,
    picks: true,
    position: { ...ROUGH, stale: true },
    what: 'an old one is a rough one',
  },
])('counts as picked: $picks, when $what', ({ picks, what: _, ...move }) => {
  expect(picksSpot(move)).toBe(picks)
})
