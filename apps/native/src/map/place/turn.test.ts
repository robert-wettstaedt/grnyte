import { expect, test } from 'vitest'
import { IDLE, leave, next, settle, stand, type Turn } from './turn'

const EXPLORE = { path: '/explore', up: false }
const PLACE = { path: '/explore/place', up: true }
const LAYERS = { path: '/map-layers', up: false }

/** Opened, and all the way up. */
const standing = (turn: Turn = IDLE) => settle(stand(turn, PLACE))
/** Closed by the app: its route is out, and it still slides away. */
const closing = (turn: Turn) => stand(leave(turn, 'ios'), EXPLORE)

test("the map's own sheet waits until the place's has slid away", () => {
  const asked = { ...standing(), aside: '/map-layers' } as const
  expect(next(asked)).toBeUndefined()
  const left = closing(asked)
  expect(next(left)).toBeUndefined()
  expect(next(settle(left))).toBe('/map-layers')
})

test('one closed on its way up is first told as arrived, then as gone', () => {
  const left = settle(closing(stand(IDLE, PLACE)))
  expect(left.leaving).toBe(true)
  expect(settle(left).leaving).toBe(false)
})

test('that also holds for a place opened after another one closed', () => {
  const again = stand(settle(closing(standing())), PLACE)
  const left = settle(closing({ ...again, aside: '/map-layers' }))
  expect(next(left)).toBeUndefined()
  expect(next(settle(left))).toBe('/map-layers')
})

test('Android waits only for the route', () => {
  const asked = { ...standing(), aside: '/map-layers' } as const
  expect(next(asked)).toBeUndefined()
  expect(next(stand(leave(asked, 'android'), EXPLORE))).toBe('/map-layers')
})

test('a sheet that came up is no longer asked for', () => {
  const shown = stand({ ...IDLE, aside: '/map-layers' }, LAYERS)
  expect(shown.aside).toBeUndefined()
  expect(stand(shown, LAYERS)).toBe(shown)
})
