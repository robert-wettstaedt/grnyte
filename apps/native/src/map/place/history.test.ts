import { expect, test } from 'vitest'
import { ask, back, CLOSED, showAgain, tap, type History } from './history'

const A = { center: [50, 8] as [number, number], zoom: 15 }
const B = { center: [51, 9] as [number, number], zoom: 18 }
const keys = ({ visits }: History) => visits.map(({ key }) => key)

test('a tap opens a place and moves no camera', () => {
  const open = tap(CLOSED, 'block-1')
  expect(keys(open)).toEqual(['block-1'])
  expect(open.move).toBeUndefined()
})

test('a place asked for from elsewhere is a camera request, one more each time', () => {
  const first = ask(CLOSED, 'area-1')
  const second = ask(first, 'block-1', A)
  expect(keys(second)).toEqual(['area-1', 'block-1'])
  expect(second.move?.request).toBeGreaterThan(first.move!.request)
  expect(second.move?.view).toBeUndefined()
})

test('the open place opened again is no second visit, and asked for again it is framed again', () => {
  const open = ask(CLOSED, 'area-1')
  expect(tap(open, 'area-1')).toBe(open)
  const again = ask(open, 'area-1', A)
  expect(again.visits).toBe(open.visits)
  expect(again.move?.request).toBeGreaterThan(open.move!.request)
  expect(showAgain(open)).toEqual(again)
})

test('back shows the place before, with the camera it was left with', () => {
  const walked = tap(ask(ask(CLOSED, 'area-1'), 'area-2', A), 'block-1', B)
  const once = back(walked)
  expect(keys(once)).toEqual(['area-1', 'area-2'])
  expect(once.move?.view).toEqual(B)
  const twice = back(once)
  expect(keys(twice)).toEqual(['area-1'])
  expect(twice.move?.view).toEqual(A)
  expect(twice.move!.request).toBeGreaterThan(once.move!.request)
})

test('back from the first place closes, and leaves the camera', () => {
  const closed = back(ask(CLOSED, 'area-1'))
  expect(closed.visits).toEqual([])
  expect(closed.move).toBeUndefined()
})

test('the same place visited twice is two visits', () => {
  const { visits } = ask(ask(ask(CLOSED, 'area-1'), 'block-1'), 'area-1')
  expect(new Set(visits.map(({ id }) => id)).size).toBe(3)
})
