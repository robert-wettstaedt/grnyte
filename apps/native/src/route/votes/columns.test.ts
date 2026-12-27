import type { Grade } from '@grnyte/shared/entities/guidebook/grade/label'
import { describe, expect, it } from 'vitest'
import { badged, columnsOf } from './columns'

// V3 covers 6A and 6A+, V4 covers 6B and 6B+.
const grades = ['5+ V2', '6A V3', '6A+ V3', '6B V4', '6B+ V4', '6C V5', '6C+ V5'].map((names, i): Grade => {
  const [font, V] = names.split(' ')
  return { FB: `FB ${font}`, id: 4 + i, V }
})

describe('the columns of the votes', () => {
  const labels = (votes: [number, number][]) => columnsOf(grades, 'FB', new Map(votes)).map(({ label }) => label)

  it('run from the lowest to the highest voted grade and keep the gap between them', () => {
    const votes = new Map([
      [4, 6],
      [9, 2],
    ])
    expect(columnsOf(grades, 'FB', votes)).toEqual([
      { count: 6, id: 4, label: '5+' },
      { count: 0, id: 5, label: '6A' },
      { count: 0, id: 6, label: '6A+' },
      { count: 0, id: 7, label: '6B' },
      { count: 0, id: 8, label: '6B+' },
      { count: 2, id: 9, label: '6C' },
    ])
  })

  it('are at least five, with the voted grades in the middle', () => {
    expect(labels([[7, 1]])).toEqual(['6A', '6A+', '6B', '6B+', '6C'])
    expect(
      labels([
        [6, 1],
        [8, 1],
      ]),
    ).toEqual(['6A', '6A+', '6B', '6B+', '6C'])
  })

  it('stay within the scale at both of its ends', () => {
    expect(labels([[4, 1]])).toEqual(['5+', '6A', '6A+', '6B', '6B+'])
    expect(labels([[10, 1]])).toEqual(['6A+', '6B', '6B+', '6C', '6C+'])
  })

  it('count grades with one name together', () => {
    const votes = new Map([
      [5, 6],
      [6, 1],
      [8, 2],
    ])
    expect(columnsOf(grades, 'V', votes).map(({ count, label }) => [label, count])).toEqual([
      ['V2', 0],
      ['V3', 7],
      ['V4', 2],
      ['V5', 0],
    ])
  })

  it('are none without a vote', () => {
    expect(columnsOf(grades, 'FB', new Map())).toEqual([])
  })
})

describe('the badges below the columns', () => {
  const below = (count: number, room: number, from = 0) =>
    Array.from({ length: count }, (_, i) => i).filter(badged(count, room, from))

  it('stand below every column while there is room', () => {
    expect(below(4, 4)).toEqual([0, 1, 2, 3])
  })

  it('keep one distance when room is short, so no two touch', () => {
    expect(below(12, 7)).toEqual([0, 2, 4, 6, 8, 10])
    expect(below(12, 4)).toEqual([0, 3, 6, 9])
  })

  it('always stand below the column they are counted from', () => {
    expect(below(12, 4, 5)).toEqual([2, 5, 8, 11])
    expect(below(9, 0, 4)).toEqual([4])
  })
})
