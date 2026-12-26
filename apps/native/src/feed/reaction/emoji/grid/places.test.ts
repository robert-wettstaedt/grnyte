import { describe, expect, it } from 'vitest'
import type { EmojiRow } from '../search'
import { groupAt, restBelow, topsOf } from './places'

const row = (opens?: number): EmojiRow => ({ cells: [], opens })
// Smileys with three rows, animals with one, food with two.
const rows = [row(0), row(), row(), row(3), row(4), row()]
const tops = topsOf(rows, 44, 30)

describe('where the groups stand in the grid', () => {
  it('counts the titles above a row, up to the end', () => {
    expect(tops).toEqual([0, 74, 118, 162, 236, 310, 354])
  })

  it('names the group at the top of what one sees', () => {
    expect(groupAt(rows, tops, 0)).toBe(0)
    expect(groupAt(rows, tops, 118)).toBe(0)
    expect(groupAt(rows, tops, 162)).toBe(3)
    expect(groupAt(rows, tops, 400)).toBe(4)
  })

  it('takes a group that is about to reach the top', () => {
    expect(groupAt(rows, tops, 139)).toBe(0)
    expect(groupAt(rows, tops, 141)).toBe(3)
  })

  it('leaves room below a last group that is lower than the list', () => {
    expect(restBelow(rows, tops, 200)).toBe(82)
    expect(restBelow(rows, tops, 100)).toBe(0)
    expect(restBelow([], [0], 200)).toBe(200)
  })

  it('stays with the first group while the list is pulled past its start', () => {
    expect(groupAt(rows, tops, -60)).toBe(0)
  })
})
