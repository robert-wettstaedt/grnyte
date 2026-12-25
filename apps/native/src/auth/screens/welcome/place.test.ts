import { describe, expect, it } from 'vitest'
import { LAYOUTS } from './fixture'
import { landFrom, logoSize } from './place'

function from(layout: (typeof LAYOUTS)[keyof typeof LAYOUTS]) {
  return landFrom({ ...layout, size: logoSize(layout.window) })
}

describe("the logo's size", () => {
  it('is 76 where the window is low, and 132 elsewhere', () => {
    expect(logoSize(LAYOUTS.side.window)).toBe(76)
    expect(logoSize(LAYOUTS.phone.window)).toBe(132)
    expect([logoSize({ height: 479, width: 800 }), logoSize({ height: 480, width: 800 })]).toEqual([76, 132])
  })
})

describe('where the landing starts', () => {
  it("is the window's middle on a phone, an Android phone, a small phone and a tablet", () => {
    expect(from(LAYOUTS.phone)).toBeCloseTo(123.5, 6)
    expect(from(LAYOUTS.android)).toBeCloseTo(122.15, 6)
    expect(from(LAYOUTS.tablet)).toBeCloseTo(126, 6)
    // A phone of 375 by 667 with 20 above and nothing below, assumed: the room is 412 high and the logo 96 into it.
    expect(landFrom({ blockTop: 472, logoTop: 140, safeTop: 20, size: 132, window: { height: 667 } })).toBeCloseTo(
      127.5,
      6,
    )
    for (const layout of [LAYOUTS.phone, LAYOUTS.android, LAYOUTS.tablet]) {
      expect(layout.logoTop + from(layout) + 66).toBeCloseTo(layout.window.height / 2, 6)
    }
  })

  it("is higher on a phone on its side, and keeps the page's gap to the block", () => {
    expect(from(LAYOUTS.side)).toBeCloseTo(88.5, 6)
    expect(LAYOUTS.side.logoTop + from(LAYOUTS.side) + 76).toBeCloseTo(LAYOUTS.side.blockTop - 16, 6)
  })

  it('keeps the top of the overshoot inside the safe area at the largest text', () => {
    expect(from(LAYOUTS.largest)).toBeCloseTo(253, 0)
    expect(LAYOUTS.largest.logoTop - from(LAYOUTS.largest) * 0.0948).toBeCloseTo(62, 1)
  })

  it('is never above the resting place', () => {
    expect(landFrom({ blockTop: 800, logoTop: 500, safeTop: 62, size: 132, window: { height: 874 } })).toBe(0)
  })
})
