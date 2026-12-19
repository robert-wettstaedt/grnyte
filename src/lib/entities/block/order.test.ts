import { describe, expect, it } from 'vitest'
import { destinationOrder } from './order'

describe('destinationOrder', () => {
  it('puts moved blocks after the ones staying', () => {
    expect(destinationOrder([1, 2], [7, 8])).toEqual([1, 2, 7, 8])
  })

  it('slots an undone move back first, keeping blocks added since after them', () => {
    // 7 was in slot 1 between 1 and 2; 9 arrived while it was away.
    expect(destinationOrder([1, 2, 9], [7], [1, 7, 2])).toEqual([1, 7, 2, 9])
  })

  it('drops what restoreOrder names that is no longer in the area', () => {
    expect(destinationOrder([2], [7], [1, 7, 2])).toEqual([7, 2])
  })
})
