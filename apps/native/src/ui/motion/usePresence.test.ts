import { describe, expect, it } from 'vitest'
import { byId, inPlace } from './usePresence'

const of = (...ids: string[]) => ids.map((id) => ({ id }))
const ids = (items: readonly { id: number | string }[]) => items.map(({ id }) => id)

describe('inPlace', () => {
  it('keeps one that left where it was', () => {
    expect(ids(inPlace(of('a', 'b', 'c'), of('a', 'c')))).toEqual(['a', 'b', 'c'])
    expect(ids(inPlace(of('a', 'b', 'c'), of('b', 'c')))).toEqual(['a', 'b', 'c'])
    expect(ids(inPlace(of('a', 'b', 'c'), of('a', 'b')))).toEqual(['a', 'b', 'c'])
  })
  it('puts one that joins where the items have it', () => {
    expect(ids(inPlace(of('a', 'c'), of('a', 'x', 'c')))).toEqual(['a', 'x', 'c'])
  })
  it('keeps those that left before one that joins at the front', () => {
    expect(ids(inPlace(of('a', 'b', 'c'), of('x', 'c')))).toEqual(['a', 'b', 'x', 'c'])
  })
  it('hands out the new item of one that stays or comes back', () => {
    const back = { id: 'b' }
    expect(inPlace(of('a', 'b'), [back])[1]).toBe(back)
  })
})

describe('byId', () => {
  it('sorts what stays, left and joins by id', () => {
    const held = [{ id: 1 }, { id: 2 }, { id: 3 }]
    expect(ids(byId(held, [{ id: 4 }, { id: 1 }, { id: 3 }]))).toEqual([1, 2, 3, 4])
  })
})
