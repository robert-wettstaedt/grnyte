import { expect, test } from 'vitest'
import { lengthOf, sampled } from './path'

test('a straight line is its points, a curve is followed', () => {
  expect(sampled('M1,2 L3,4 L5,6')).toEqual([
    { x: 1, y: 2 },
    { x: 3, y: 4 },
    { x: 5, y: 6 },
  ])
  const curve = sampled('M0,0 C0,10 10,10 10,0')
  expect(curve).toHaveLength(9)
  expect(curve[4]).toEqual({ x: 5, y: 7.5 })
  expect(sampled('')).toEqual([])
})

test('a line is as long as its pieces together', () => {
  expect(lengthOf('M0,0 L3,4 L3,10')).toBe(11)
  expect(lengthOf('M0,0 C0,10 10,10 10,0')).toBeGreaterThan(10)
  expect(lengthOf('')).toBe(0)
})
