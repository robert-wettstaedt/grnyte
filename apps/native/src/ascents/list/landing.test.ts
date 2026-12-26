import { expect, test } from 'vitest'
import { landing } from './landing'

const bars = { bottom: 80, top: 150 }

test('a list that fits stays where it rests, below the top bar', () => {
  expect(landing({ content: 460, row: 320, view: 1300 }, bars)).toBe(-150)
})

test('a row near the start never pulls the content behind the top bar', () => {
  expect(landing({ content: 4000, row: 60, view: 800 }, bars)).toBe(-150)
})

test('a row in the middle lands a fifth below the top bar', () => {
  expect(landing({ content: 4000, row: 2000, view: 800 }, bars)).toBe(2000 - 150 - 0.2 * (800 - 150 - 80))
})

test('a row at the end stops with the content above the bottom bar', () => {
  expect(landing({ content: 4000, row: 3950, view: 800 }, bars)).toBe(4000 - 800 + 80)
})
