import { expect, it } from 'vitest'
import { indexOf } from './pages'

it('follows the page on screen when a file before it comes or goes', () => {
  expect(indexOf(['b', 'c'], { id: 'c', index: 2 })).toBe(1)
  expect(indexOf(['new', 'a', 'b', 'c'], { id: 'c', index: 2 })).toBe(3)
})

it('shows the next file when the one on screen goes, and the last when it was the last', () => {
  expect(indexOf(['a', 'c'], { id: 'b', index: 1 })).toBe(1)
  expect(indexOf(['a', 'b'], { id: 'c', index: 2 })).toBe(1)
  expect(indexOf([], { id: 'a', index: 0 })).toBe(0)
})
