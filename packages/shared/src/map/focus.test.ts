import { boxFocus, pointFocus } from '#map/focus'
import { ENTITY_FOCUS_ZOOM } from '#map/tiers'
import { expect, it } from 'vitest'

it('frames a point close up, keeping a closer view', () => {
  expect(pointFocus({ lat: 48, long: 11 }, [1, 2, 3, 4])).toEqual({
    center: [48, 11],
    minZoom: ENTITY_FOCUS_ZOOM,
    padding: [1, 2, 3, 4],
  })
})

it('frames points by the box around them, latitude first', () => {
  const points = [
    { lat: 48, long: 12 },
    { lat: 47, long: 11 },
  ]
  expect(boxFocus(points, [0, 0, 0, 0])).toEqual({ extent: [47, 11, 48, 12], padding: [0, 0, 0, 0] })
  expect(boxFocus([], [0, 0, 0, 0])).toBeNull()
})
