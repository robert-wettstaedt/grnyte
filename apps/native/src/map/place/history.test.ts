import { describe, expect, it, test } from 'vitest'
import { ask, back, close, CLOSED, endSearch, RESULTS, showAgain, showResults, tap, type History } from './history'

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

test('a swiped place below the open one goes alone', () => {
  const opened = ask(tap(tap(CLOSED, 'block-1'), 'block-2', A), 'block-3', B)
  const [first, swiped, open] = opened.visits
  const left = back(opened, swiped.id)
  expect(left.visits).toEqual([first, open])
  expect(left.move).toEqual(opened.move)
  expect(back(opened, open.id)).toEqual(back(opened))
  expect(back(left, swiped.id)).toEqual(left)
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

describe('the search results as a step', () => {
  it('shows the results alone, whatever was open', () => {
    const shown = showResults(tap(tap(CLOSED, 'area-1'), 'block-2'), true)
    expect(keys(shown)).toEqual([RESULTS])
  })

  it('asks the camera only for a search that was sent', () => {
    expect(showResults(CLOSED, true).move).toEqual({ request: 1 })
    expect(showResults(CLOSED, false).move).toBeUndefined()
  })

  it('makes a search sent again a new request and a new page, and keeps the page under a result', () => {
    const first = showResults(CLOSED, true)
    const again = showResults(first, true)
    expect(again.move?.request).not.toBe(first.move?.request)
    expect(again.visits[0].id).not.toBe(first.visits[0].id)
    expect(showResults(first, false).visits[0].id).toBe(first.visits[0].id)
  })

  it('goes back to the results when a place opened from them is closed, and the camera stays', () => {
    const place = ask(showResults(CLOSED, true), 'block-2')
    expect(keys(place)).toEqual([RESULTS, 'block-2'])
    const closed = close(place)
    expect(keys(closed)).toEqual([RESULTS])
    expect(closed.move).toBeUndefined()
  })

  it('closes the results themselves, and a place without results below', () => {
    expect(keys(close(showResults(CLOSED, true)))).toEqual([])
    expect(keys(close(tap(CLOSED, 'block-2')))).toEqual([])
  })

  it('ends the search under an open place and leaves the place', () => {
    const place = tap(showResults(CLOSED, true), 'block-2')
    expect(keys(endSearch(place))).toEqual(['block-2'])
    expect(keys(endSearch(showResults(CLOSED, true)))).toEqual([])
    expect(endSearch(place).move).toBeUndefined()
  })
})
