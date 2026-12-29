import { expect, it } from 'vitest'
import { nearest } from './nearest'

const columns = [0, 6, 0, 0, 9, 0, 2, 0].map((count, id) => ({ count, grades: [id], id, label: `${id}` }))
const at = (index: number) => nearest(columns, index)?.id

it('is the column itself when it has a count', () => {
  expect(at(6)).toBe(6)
})

it('is the nearest with a count beside an empty place', () => {
  expect(at(2)).toBe(1)
  expect(at(3)).toBe(4)
})

it('is the higher one of two as near, on either side', () => {
  expect(at(5)).toBe(4)
  expect(nearest([...columns].reverse(), 2)?.id).toBe(4)
})

it('is the last one past an end', () => {
  expect(at(-3)).toBe(1)
  expect(at(20)).toBe(6)
})

it('is none without a count', () => {
  expect(nearest([], 0)).toBeUndefined()
})
