import { rungSpans, scaleRungs, type Grade } from '#entities/guidebook/grade/label'
import { barHeight, boundsOf, indexesOf, moveThumb, rungCounts, rungOf } from '#entities/guidebook/grade/range'
import { describe, expect, it } from 'vitest'

// V3 covers 6A and 6A+, V4 covers 6B and 6B+.
const grades = ['5+ V2', '6A V3', '6A+ V3', '6B V4', '6B+ V4', '6C V5'].map((names, i): Grade => {
  const [font, V] = names.split(' ')
  return { FB: `FB ${font}`, id: 4 + i, V }
})
const spans = rungSpans(grades, scaleRungs(grades, 'V'))

describe('a grade range', () => {
  it('finds the rung of a grade, and the nearest for one off the end', () => {
    expect([1, 2, 3].map((index) => rungOf(spans, index))).toEqual([1, 1, 2])
    expect(rungOf(spans, -1)).toBe(0)
    expect(rungOf(spans, 99)).toBe(3)
  })

  it('sums the routes of every grade a rung covers', () => {
    const counts = new Map([
      [5, 2],
      [6, 3],
      [9, 1],
    ])
    expect(rungCounts(grades, spans, counts)).toEqual([0, 5, 0, 1])
  })

  it('stores no bound at either end', () => {
    expect(boundsOf(grades, [0, 5])).toEqual({ maxGrade: undefined, minGrade: undefined })
    expect(boundsOf(grades, [1, 4])).toEqual({ maxGrade: 8, minGrade: 5 })
  })

  it('reads stored bounds back, and one it does not know as none', () => {
    expect(indexesOf(grades, { maxGrade: 8, minGrade: 5 })).toEqual([1, 4])
    expect(indexesOf(grades, { maxGrade: 99 })).toEqual([0, 5])
  })

  it('keeps a small bar visible and an empty rung flat', () => {
    expect([0, 1, 100].map((count) => barHeight(count, 100))).toEqual([0, 10, 100])
    expect(barHeight(0, 0)).toBe(0)
  })
})

describe('moveThumb', () => {
  it('takes the whole rung: the lower thumb its first grade, the upper its last', () => {
    expect(moveThumb(spans, [0, 5], 0, 1)).toEqual([1, 5])
    expect(moveThumb(spans, [0, 5], 1, 1)).toEqual([0, 2])
  })

  it('stops a thumb at the other one and at the ends', () => {
    expect(moveThumb(spans, [1, 2], 0, 3)).toEqual([1, 2])
    expect(moveThumb(spans, [3, 4], 1, 0)).toEqual([3, 4])
    expect(moveThumb(spans, [1, 2], 0, -4)).toEqual([0, 2])
    expect(moveThumb(spans, [1, 2], 1, 9)).toEqual([1, 5])
  })
})
