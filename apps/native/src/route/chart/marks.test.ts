import { describe, expect, it } from 'vitest'
import { FONT_LADDER } from '../../forms/fields/grade/fixture'
import { columnsOf } from './columns'
import { PYRAMID } from './fixture'
import { GAP, marksOf } from './marks'

/** As wide as the chart is on a phone. */
const PHONE = 328
const whole = columnsOf(FONT_LADDER, 'FB', PYRAMID)
const columns = (...counts: number[]) => counts.map((count, id) => ({ count, grades: [id], id, label: '6A' }))
const placeOf = (label: string) => whole.findIndex((column) => column.label === label)

describe('the grades below the columns', () => {
  const below = (of: typeof whole, width: number, textScale = 1, selected?: number) =>
    marksOf(of, width, textScale, selected).flatMap((mark, i) => (mark.badge ? [i] : []))
  const labels = (selected?: string, textScale = 1) =>
    below(whole, PHONE, textScale, selected == null ? undefined : placeOf(selected)).map((i) => whole[i].label)

  it('stand below every column while there is room', () => {
    expect(below(columns(1, 5, 0, 2), PHONE)).toEqual([0, 1, 2, 3])
    expect(below(columns(1, 5, 0, 2), PHONE, 1, 1)).toEqual([0, 1, 2, 3])
  })

  it('stand at the tallest, at both ends, and evenly between them', () => {
    expect(labels()).toEqual(['3', '6A', '6C+', '7B+', '8B', '9A'])
  })

  it('stand at every tallest one', () => {
    const twins = columns(1, 2, 3, 9, 3, 2, 2, 3, 9, 3, 2, 2, 1)
    expect(below(twins, 180)).toEqual([0, 3, 8, 12])
  })

  it('leave an end out that is too close to the tallest', () => {
    expect(below(columns(3, 9, 3, 2, 2, 1, 1, 1), 116)).toEqual([1, 4, 7])
  })

  it('stay where they are when a bar is selected, but for those its own would touch', () => {
    expect(labels('6B+')).toEqual(['3', '6A', '6B+', '7B+', '8B', '9A'])
    expect(labels('6A+')).toEqual(['3', '6A+', '6C+', '7B+', '8B', '9A'])
  })

  it('keep more distance in large text', () => {
    expect(labels(undefined, 2)).toEqual(['3', '6A', '7A', '8A', '9A'])
  })

  it('stay evenly spaced when a long one at the end moved inward', () => {
    const range = whole.slice(0, 23).map((column) => ({ ...column, count: Math.max(1, column.count) }))
    expect(below(range, PHONE, 1.2).map((i) => range[i].label)).toEqual(['3', '6A', '7A', '7C+', '8C+'])
  })

  it('keep the distance of their counts where those are wider', () => {
    const short = columns(300, 200, 190, 180, 170, 160, 150, 140).map((column) => ({ ...column, label: '4' }))
    expect(below(short, 356, 2)).toEqual([0, 2, 5, 7])
  })
})

describe('a grade at the edge of the chart', () => {
  const long = whole.map((column) => ({ ...column, label: '8C+' }))
  const shifts = (textScale: number) => marksOf(long, PHONE, textScale).map(({ shift }) => Math.round(shift))

  it('stands in the middle below its bar while the card has room for it', () => {
    expect(marksOf(whole, PHONE, 1).every(({ shift }) => shift === 0)).toBe(true)
  })

  it('moves inward in large text, so that it stays in the card', () => {
    expect([shifts(2)[0], shifts(2)[1], shifts(2)[23]]).toEqual([14, 0, -14])
  })
})

describe('the grades of every range, in every text size, with any bar selected', () => {
  it('never touch', () => {
    const pitch = (count: number) => (PHONE + GAP) / count
    // Measured: the ends of a badge and its letters.
    const wide = (label: string, textScale: number) => (16 + 8.2 * label.length) * Math.min(textScale, 1.5)
    for (const [first, last] of [
      [0, 24],
      [0, 22],
      [4, 23],
      [3, 14],
      [9, 21],
    ]) {
      const range = whole.slice(first, last).map((column) => ({ ...column, count: Math.max(1, column.count) }))
      for (const textScale of [1, 1.35, 2]) {
        for (const selected of [undefined, ...range.keys()]) {
          const badges = marksOf(range, PHONE, textScale, selected).flatMap(({ badge, shift }, i) =>
            badge ? [{ at: i * pitch(range.length) + shift, half: wide(range[i].label, textScale) / 2 }] : [],
          )
          const gaps = badges.slice(1).map(({ at, half }, i) => at - half - (badges[i].at + badges[i].half))
          expect(Math.min(...gaps)).toBeGreaterThanOrEqual(GAP - 0.01)
        }
      }
    }
  })
})

describe('the counts above the columns', () => {
  const numbered = (of: typeof whole, width: number, textScale = 1, selected?: number) =>
    marksOf(of, width, textScale, selected).flatMap((mark, i) => (mark.numbered ? [i] : []))

  it('all stand there while the widest has room', () => {
    expect(numbered(columns(7, 312, 96, 41, 5, 3), 200)).toEqual([0, 1, 2, 3, 4, 5])
  })

  it('stand with the grades when it has none', () => {
    expect(numbered(whole, PHONE).map((i) => whole[i].count)).toEqual([3, 312, 88, 18, 2, 1])
  })

  it('give way to a taller bar that they would run into, except at the selected column', () => {
    const steep = columns(312, 274, 228, 161, 143, 88, 74, 39)
    expect(numbered(steep, 116)).toEqual([0, 7])
    expect(numbered(steep, 116, 1, 4)).toEqual([0, 4, 7])
  })
})
