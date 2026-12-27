import { expect, it } from 'vitest'
import { windowAnswer, type WindowRow } from './window'

const rows = (cards: (null | string)[], horizon?: { ms: number; nid: number }): WindowRow[] =>
  cards.map((card) => ({ card, horizon_ms: horizon?.ms ?? null, horizon_nid: horizon?.nid ?? null }))
const HORIZON = { ms: 1000, nid: 7 }

it('is whole when no pair of region and category is full', () => {
  expect(windowAnswer(rows(['a', 'b']), 50)).toEqual({ cards: ['a', 'b'], complete: true })
  expect(windowAnswer(rows([null]), 50)).toEqual({ cards: [], complete: true })
})

it('is short when it stops at the horizon, and whole when it holds all that were asked for', () => {
  expect(windowAnswer(rows(['a', 'b'], HORIZON), 3).complete).toBe(false)
  expect(windowAnswer(rows(['a', 'b'], HORIZON), 2).complete).toBe(true)
})

it('is whole after an event at or above the horizon', () => {
  const after = (createdAt: number, id: number) => windowAnswer(rows([null], HORIZON), 50, { createdAt, id }).complete
  expect(after(1001, 1)).toBe(true)
  expect(after(1000, 7)).toBe(true)
  expect(after(1000, 6)).toBe(false)
  expect(after(999, 9)).toBe(false)
})
