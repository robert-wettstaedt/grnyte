import type { LonLat } from '@grnyte/shared/map/markers/hull'
import type { Box } from '@grnyte/shared/map/reveal'
import { expect, it } from 'vitest'
import { searchFocus } from './searchFocus'
import type { View } from './selection'

const VIEW: View = { centre: [10, 50], size: [400, 800], zoom: 12 }
/** A sheet over the lower half. */
const FREE: Box = [0, 0, 400, 400]
const PADDING: [number, number, number, number] = [0, 0, 400, 0]
// Above the centre, so in the free half at zoom 12, about 2 km north.
const SEEN: LonLat = [10, 50.02]
// Under the sheet.
const COVERED: LonLat = [10, 49.98]
const NEAR: LonLat = [10.3, 50.2]
const NEARBY: LonLat = [10.5, 50.3]
const FAR: LonLat = [2.6, 48.4]

it('stays when a match is in the free part of the map, even a worse one', () => {
  expect(searchFocus([FAR, SEEN], VIEW, FREE, PADDING)).toBeNull()
})

it('stays when nothing matches', () => {
  expect(searchFocus([], VIEW, FREE, PADDING)).toBeNull()
})

it('goes to the best match when the only one in view is under the sheet', () => {
  expect(searchFocus([COVERED], VIEW, FREE, PADDING)).toMatchObject({ center: [49.98, 10], padding: PADDING })
})

it('frames the best match with those within 50 km of it, not the ones across the continent', () => {
  expect(searchFocus([NEAR, FAR, NEARBY], VIEW, FREE, PADDING)).toEqual({
    extent: [50.2, 10.3, 50.3, 10.5],
    padding: PADDING,
  })
  expect(searchFocus([FAR, NEAR, NEARBY], VIEW, FREE, PADDING)).toMatchObject({ center: [48.4, 2.6] })
})
