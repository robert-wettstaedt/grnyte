import { expect, test } from 'vitest'
import { keyOf } from './item'

test('an area and a block with the same id are two rows', () => {
  expect(keyOf({ id: 5, kind: 'area' })).not.toBe(keyOf({ id: 5, kind: 'block' }))
  expect(keyOf({ id: 5, kind: 'block' })).not.toBe(keyOf({ id: 5, kind: 'route' }))
})

test('a sector is an area', () => {
  expect(keyOf({ id: 5, kind: 'sector' })).toBe(keyOf({ id: 5, kind: 'area' }))
})

test('a block opened inside the area of its number is another level', () => {
  const area = { id: 5, kind: 'area' as const, label: 'Moss Wall' }
  const block = { id: 5, kind: 'block' as const, label: 'Slab' }
  expect(keyOf(block)).not.toBe(keyOf(area))
})

test('the region has a key of its own, whatever areas there are', () => {
  const region = keyOf({ id: null, kind: 'region' })
  expect(region).toBe('region')
  expect(region).not.toBe(keyOf({ id: 0, kind: 'area' }))
})
