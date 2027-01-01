import { describe, expect, it } from 'vitest'
import { orderBase } from './order'

describe('orderBase', () => {
  it('takes a block that arrived after the first drag in at its stored slot', () => {
    expect(orderBase(['a', 'b', 'c'], ['a', 'x', 'b', 'c'])).toEqual(['a', 'x', 'b', 'c'])
  })

  it('keeps its order when a reorder synced in, and drops a block that left', () => {
    expect(orderBase(['a', 'b', 'c'], ['c', 'a'])).toEqual(['a', 'c'])
  })
})
