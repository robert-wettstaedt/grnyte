import { expect, test } from 'vitest'
import { IDLE, leave, next, settle, stand, type Turn } from './turn'

const EXPLORE = { os: 'ios', path: '/explore', up: false }
const PLACE = { ...EXPLORE, path: '/explore/place', up: true }
const LAYERS = { ...EXPLORE, path: '/map-layers' }
const FORM = { ...EXPLORE, path: '/areas/7/edit' }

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

/** The form that a place's menu opened, all the way up. */
const editing = () => {
  const left = settle(closing({ ...standing(), aside: '/areas/7/edit' }))
  expect(next(left)).toBe('/areas/7/edit')
  return settle(stand(left, FORM))
}

test('after a form the next sheet waits until the form has slid away', () => {
  const left = stand(editing(), EXPLORE)
  expect(left.leaving).toBe(true)
  expect(settle(left).leaving).toBe(false)
})

test('the move page counts as such a form', () => {
  const left = settle(closing({ ...standing(), aside: '/areas/7/move' }))
  expect(next(left)).toBe('/areas/7/move')
  const moving = settle(stand(left, { ...FORM, path: '/areas/7/move' }))
  expect(stand(moving, EXPLORE).leaving).toBe(true)
})

test('a form closed on its way up is first told as arrived, then as gone', () => {
  const left = settle(stand(stand(IDLE, FORM), EXPLORE))
  expect(left.leaving).toBe(true)
  expect(settle(left).leaving).toBe(false)
})

test('a form that a finger took away tells its end before its path goes, and nothing waits', () => {
  expect(stand(settle(editing()), EXPLORE).leaving).toBe(false)
})

test("a form's own pages are still the form", () => {
  const typing = stand(editing(), { ...FORM, path: '/areas/7/edit/description' })
  expect(typing.leaving).toBe(false)
  expect(stand(typing, EXPLORE).leaving).toBe(true)
})

test('nothing waits for a form on Android, or for one that a link opened over a standing place', () => {
  expect(stand(editing(), { ...EXPLORE, os: 'android' }).leaving).toBe(false)
  const linked = settle(stand(standing(), { ...FORM, up: true }))
  expect(stand(linked, PLACE).leaving).toBe(false)
})

test("a page waits for the place's sheet too, and is not asked for again on the way back", () => {
  const page = { ...EXPLORE, path: '/explore/routes/12' }
  const asked = { ...standing(), aside: '/explore/routes/12' } as const
  expect(next(asked)).toBeUndefined()
  const left = settle(closing(asked))
  expect(next(left)).toBe('/explore/routes/12')
  expect(next(stand(stand(left, page), EXPLORE))).toBeUndefined()
})

test('the map that moves a block takes its turn as a form does', () => {
  const left = settle(closing({ ...standing(), aside: '/blocks/7/location' }))
  expect(next(left)).toBe('/blocks/7/location')
  const shown = settle(stand(left, { ...EXPLORE, path: '/blocks/7/location' }))
  expect(shown).toMatchObject({ aside: undefined, sheet: 'form' })
  expect(stand(shown, EXPLORE).leaving).toBe(true)
})

test('a merge waits for the sheet as an edit does, and is not asked for again on its later pages', () => {
  const left = settle(closing({ ...standing(), aside: '/areas/7/merge' }))
  expect(next(left)).toBe('/areas/7/merge')
  const shown = settle(stand(left, { ...EXPLORE, path: '/areas/7/merge' }))
  expect(shown).toMatchObject({ aside: undefined, sheet: 'form' })
  expect(next(stand(shown, { ...EXPLORE, path: '/areas/7/merge/confirm' }))).toBeUndefined()
})
