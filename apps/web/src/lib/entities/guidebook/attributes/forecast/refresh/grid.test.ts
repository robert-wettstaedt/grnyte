import { expect, it } from 'vitest'
import { gridCell } from './grid'

it.each([
  ['a point inside', 46.5712, 9.4478, 46.55, 9.45],
  ['south and west of zero', -33.0123, -0.0456, -33.05, -0.05],
  ['on an edge, which belongs to the cell above it', 46.5, 9.4, 46.55, 9.45],
])('gives the centre of the cell of %s', (_, lat, long, centreLat, centreLong) => {
  expect(gridCell({ lat, long }).centre).toEqual({ lat: centreLat, long: centreLong })
})

it('gives one key to every point of a cell and another to its neighbour', () => {
  const { key } = gridCell({ lat: 46.5712, long: 9.4478 })
  expect(gridCell({ lat: 46.5, long: 9.4999 }).key).toBe(key)
  expect(gridCell({ lat: 46.4999, long: 9.4478 }).key).not.toBe(key)
  expect(gridCell({ lat: 46.5712, long: 9.5 }).key).not.toBe(key)
})
