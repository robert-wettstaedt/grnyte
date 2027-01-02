import { describe, expect, it } from 'vitest'
import { scrolls, starts, stripHeight, tileWidths } from './sizes'

const PHONE = 361
const TABLET = 640
const wide = 0.85 * PHONE

describe('stripHeight', () => {
  it('is 236 in a card as wide as a phone', () => expect(stripHeight(PHONE, false)).toBe(236))
  it('is 16:9 of a wide card', () => expect(stripHeight(TABLET, false)).toBe(360))
  it('stays 236 in a low window', () => expect(stripHeight(TABLET, true)).toBe(236))
})

describe('tileWidths', () => {
  it('has none without files', () => expect(tileWidths([], PHONE, 236)).toEqual([]))
  it('gives one the card', () => expect(tileWidths([3 / 4], PHONE, 236)).toEqual([PHONE]))
  it('lets two share it less the gap', () => expect(tileWidths([3 / 4, 16 / 9], PHONE, 236)).toEqual([179, 179]))

  it('gives each of many its shape, between 9:16 and 85 % of the card', () => {
    const [narrow, own, widest] = tileWidths([0.3, 1, 3], PHONE, 236)
    expect(narrow).toBeCloseTo((236 * 9) / 16)
    expect(own).toBeCloseTo(236)
    expect(widest).toBeCloseTo(wide)
  })

  it('counts a video without a shape as 16:9', () => {
    expect(tileWidths([undefined, 1, 1], TABLET, 236)[0]).toBeCloseTo((236 * 16) / 9)
  })

  it('stretches tiles that are narrower than the card together', () => {
    const widths = tileWidths([3 / 4, 3 / 4, 3 / 4], TABLET, 236)
    widths.forEach((width) => expect(width).toBeCloseTo((TABLET - 6) / 3))
  })

  it('shows 40 of the first tile that does not fit', () => {
    const [first, second, third] = tileWidths([3 / 4, 3 / 4, 3 / 4], PHONE, 236)
    expect(first + 3 + second + 3).toBeCloseTo(PHONE - 40)
    expect(first).toBeCloseTo(second)
    expect(third).toBeCloseTo(177)
  })

  it('lets the 40 win over the least width', () => {
    const widths = tileWidths([9 / 16, 9 / 16, 9 / 16, 9 / 16], TABLET, 360)
    expect(widths[0]).toBeCloseTo(197)
    expect(widths[3]).toBeCloseTo(202.5)
  })

  it('leaves a tile alone that shows enough of itself', () => {
    tileWidths([4 / 3, 4 / 3, 4 / 3], PHONE, 236).forEach((width) => expect(width).toBeCloseTo(wide))
  })
})

describe('scrolls', () => {
  it('stays when the photos and their gaps fill the card', () => {
    expect(scrolls([179, 179], 361)).toBe(false)
  })

  it('scrolls when the gaps push the last one past the edge', () => {
    expect(scrolls([120, 120, 120], 361)).toBe(true)
  })
})

describe('starts', () => {
  it('names where each photo begins, gaps included', () => {
    expect(starts([100, 50, 80])).toEqual([0, 103, 156])
  })
})
