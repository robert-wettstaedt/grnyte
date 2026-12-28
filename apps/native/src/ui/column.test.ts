import { expect, it } from 'vitest'
import { columnInsets } from './column'

it('is what the system keeps clear on a phone', () => {
  expect(columnInsets(400, { left: 0, right: 0 })).toEqual({ left: 0, right: 0 })
  expect(columnInsets(700, { left: 59, right: 24 })).toEqual({ left: 59, right: 24 })
})

it('reaches from the edge of a wide window to the column in the middle of what is clear', () => {
  expect(columnInsets(872, { left: 0, right: 0 })).toEqual({ left: 100, right: 100 })
  expect(columnInsets(872, { left: 100, right: 0 })).toEqual({ left: 150, right: 50 })
})
