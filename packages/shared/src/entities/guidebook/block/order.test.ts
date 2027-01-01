import { destinationOrder, reorderedSlots } from '#entities/guidebook/block/order'
import { describe, expect, it } from 'vitest'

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

describe('reorderedSlots', () => {
  it('puts the named blocks in the slots they held, in the order given, and leaves the rest', () => {
    expect(reorderedSlots(['a', 'b', 'c', 'd'], ['c', 'b'])).toEqual(['a', 'c', 'b', 'd'])
  })

  it('drops a name the area does not hold, and a repeat', () => {
    expect(reorderedSlots(['a', 'b'], ['x', 'b', 'a', 'b'])).toEqual(['b', 'a'])
  })
})
