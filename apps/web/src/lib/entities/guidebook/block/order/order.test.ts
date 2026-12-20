import { describe, expect, it } from 'vitest'
import { destinationOrder, orderBase, reorderedSlots } from './order'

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

describe('orderBase', () => {
  it('takes a block that arrived after the first drag in at its stored slot', () => {
    expect(orderBase(['a', 'b', 'c'], ['a', 'x', 'b', 'c'])).toEqual(['a', 'x', 'b', 'c'])
  })

  it('keeps its order when a reorder synced in, and drops a block that left', () => {
    expect(orderBase(['a', 'b', 'c'], ['c', 'a'])).toEqual(['a', 'c'])
  })
})
