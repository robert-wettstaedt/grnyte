import { expect, test } from 'vitest'
import {
  atMap,
  coveredBy,
  locating,
  lowest,
  mapInFront,
  mapInView,
  sheetUp,
  spotMap,
  surfaceOf,
  turnsSolid,
} from './surface'

test.each([
  [599, 800, 'sheet'],
  [360, 480, 'sheet'],
  [600, 800, 'panel'],
  [599, 479, 'card'],
  [851, 393, 'card'],
])('a place in a window of %i x %i dp opens in a %s', (width, height, surface) => {
  expect(surfaceOf({ height, width })).toBe(surface)
})

test.each([
  ['/explore', true],
  ['/explore/place', true],
  // The map's own sheets take its place, everything else from the stack around the tabs goes over it.
  ['/map-filter', false],
  ['/map-filter/tags', false],
  ['/map-layers', false],
  ['/media/7', true],
  ['/feed', false],
  ['/feed/12', false],
  ['/profile', false],
  ['/explore/places', false],
  ['/explore/route/3', false],
])('iOS shows the sheet at %s: %s', (path, allowed) => {
  expect(sheetUp({ os: 'ios', path, surface: 'sheet', up: true })).toBe(allowed)
  expect(sheetUp({ os: 'ios', path, surface: 'sheet', up: false })).toBe(allowed)
})

test.each(['ios', 'android'])(
  'a form leaves the sheet as it is on %s: one that stands stays, and none comes up',
  (os) => {
    for (const path of [
      '/areas/7/edit',
      '/areas/7/edit/description',
      '/routes/3/ascents/add',
      '/blocks/2/edit',
      '/blocks/2/move',
      '/blocks/2/location',
      '/blocks/2/location/layers',
      '/areas/7/merge',
      '/blocks/2/merge/confirm',
      '/areas/add',
    ]) {
      expect(sheetUp({ os, path, surface: 'sheet', up: true })).toBe(true)
      expect(sheetUp({ os, path, surface: 'sheet', up: false })).toBe(false)
    }
  },
)

test('a turned phone puts the sheet away, but on iOS not from under a form, which would go with it', () => {
  expect(sheetUp({ os: 'ios', path: '/explore/place', surface: 'card', up: true })).toBe(false)
  expect(sheetUp({ os: 'android', path: '/explore/place', surface: 'card', up: true })).toBe(false)
  expect(sheetUp({ os: 'ios', path: '/areas/7/edit', surface: 'card', up: true })).toBe(true)
})

// Seen on an iPhone 874 points high.
test.each([
  [423, false],
  [606, false],
  [615, true],
  [812, true],
])('iOS draws a sheet %i points high solid: %s', (sheet, solid) => {
  expect(turnsSolid(sheet, { height: 874, top: 62 })).toBe(solid)
})

test('an open place keeps the tab bar away on the map and on what lies over it', () => {
  expect(['/explore', '/explore/place', '/map-layers', '/media/7'].map(atMap)).toEqual([true, true, true, true])
  expect(['/feed', '/feed/12', '/profile', '/explore/route/3'].map(atMap)).toEqual([false, false, false, false])
  expect(atMap('/blocks/1/topos/2')).toBe(false)
  expect(['/areas/7/edit', '/blocks/2/edit'].map(atMap)).toEqual([true, true])
})

test('the map shows on its tab, under an open place and under its own sheets, not under a full page', () => {
  expect(['/explore', '/explore/place', '/map-layers'].map(mapInView)).toEqual([true, true, true])
  expect(['/media/7', '/routes/3/ascents/add', '/feed', '/profile', '/explore/route/3'].map(mapInView)).toEqual(
    Array(5).fill(false),
  )
})

test('the map or its place is in front, not one of the sheets of the map or a full page', () => {
  expect(['/explore', '/explore/place'].map(mapInFront)).toEqual([true, true])
  expect(['/map-filter', '/media/7', '/feed', '/explore/route/3'].map(mapInFront)).toEqual(Array(4).fill(false))
})

test('on Android a turned phone puts the sheet away under a form too, or it would slide out beside the card later', () => {
  expect(sheetUp({ os: 'android', path: '/areas/7/edit', surface: 'card', up: true })).toBe(false)
  expect(sheetUp({ os: 'android', path: '/areas/7/edit', surface: 'sheet', up: true })).toBe(true)
})

test('Android hides the sheet by itself, and brings none up behind another page', () => {
  expect(sheetUp({ os: 'android', path: '/feed', surface: 'sheet', up: true })).toBe(true)
  expect(sheetUp({ os: 'android', path: '/explore/route/3', surface: 'sheet', up: true })).toBe(true)
  expect(sheetUp({ os: 'android', path: '/feed', surface: 'sheet', up: false })).toBe(false)
  expect(sheetUp({ os: 'android', path: '/explore', surface: 'sheet', up: false })).toBe(true)
})

const phone = { bottom: 34, height: 844, left: 0, top: 47 }

test('the lowest height shows the header and nothing below it', () => {
  // iOS measures a sheet between the safe areas, Android from the bottom of the window.
  expect(lowest(90, phone, 'ios')).toBeCloseTo(90 / 763)
  expect(lowest(90, phone, 'android')).toBeCloseTo(124 / 844)
})

test('the lowest height never passes the middle one, or the sheet stops the app', () => {
  expect(lowest(200, { ...phone, height: 360 }, 'android')).toBe(0.5)
})

test('the sheet covers the bottom up to where it rests, and counts as half at full height', () => {
  const at = (rest: number) => coveredBy({ header: 90, rest, surface: 'sheet', window: phone }, 'android')
  expect(at(0)).toEqual({ bottom: 124, left: 0 })
  expect(at(1)).toEqual({ bottom: 422, left: 0 })
  expect(at(2)).toEqual(at(1))
})

test.each([
  ['panel', 380],
  ['card', 340],
] as const)('the %s covers the leading side only', (surface, wide) => {
  const { bottom, left } = coveredBy({ header: 90, rest: 1, surface, window: { ...phone, left: 47 } }, 'ios')
  expect(bottom).toBe(0)
  expect(left).toBeGreaterThanOrEqual(47 + wide)
})

test('the card keeps its gap from an edge without a cutout', () => {
  expect(coveredBy({ header: 90, rest: 1, surface: 'card', window: { ...phone, left: 0 } }, 'ios').left).toBe(348)
})

test('the position is read for the map and for the page of a route, not for what lies over them', () => {
  expect(['/explore', '/explore/place', '/map-layers', '/feed/routes/3', '/explore/routes/-2'].map(locating)).toEqual(
    Array(5).fill(true),
  )
  expect(['/feed', '/routes/3/ascents/add', '/explore/routes/3/ascents', '/blocks/1/topos/2'].map(locating)).toEqual(
    Array(4).fill(false),
  )
})

const SPOT_MAPS = [
  '/blocks/2/edit/location',
  '/blocks/2/edit/layers',
  '/blocks/2/edit/credits',
  '/blocks/2/location',
  '/blocks/2/location/layers',
  '/blocks/2/location/credits',
  '/areas/2/parking/edit',
  '/areas/2/parking/edit/path',
  '/areas/2/parking/edit/layers',
  '/areas/2/parking/edit/credits',
]

test('the maps to pick a spot on read the position, below their own sheets too', () => {
  expect(SPOT_MAPS.map(locating)).toEqual(Array(10).fill(true))
  expect(SPOT_MAPS.map(spotMap)).toEqual(Array(10).fill(true))
  expect(['/blocks/2/edit', '/blocks/2/edit/description', '/areas/2/edit'].map(locating)).toEqual(Array(3).fill(false))
})

test('the map of Explore stays unloaded below the maps to pick a spot on', () => {
  expect(SPOT_MAPS.map(mapInView)).toEqual(Array(10).fill(false))
  expect(['/explore', '/map-layers', '/blocks/2/edit', '/areas/2/edit', '/areas/2/parking'].map(spotMap)).toEqual(
    Array(5).fill(false),
  )
})
