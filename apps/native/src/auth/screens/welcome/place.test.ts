import { describe, expect, it } from 'vitest'
import { LAYOUTS } from './fixture'
import { landing, logoSize } from './place'

/** Where the logo stands in a layout, once its landing has gone this share of its way. */
function at(layout: (typeof LAYOUTS)[keyof typeof LAYOUTS], share: number) {
  return landing({ ...layout, size: logoSize(layout.window) }, share)
}

/** The farthest the landing's spring goes, worked out by hand from its damping of 0.6. */
const FARTHEST = 1.0948

describe("the logo's size", () => {
  it('is 76 where the window is low, and 132 elsewhere', () => {
    expect(logoSize(LAYOUTS.side.window)).toBe(76)
    expect(logoSize(LAYOUTS.phone.window)).toBe(132)
    expect([logoSize({ height: 479, width: 800 }), logoSize({ height: 480, width: 800 })]).toEqual([76, 132])
  })
})

describe('the landing', () => {
  it("starts at the splash's logo in every window: 132 wide, in the window's middle", () => {
    for (const layout of Object.values(LAYOUTS)) {
      const size = logoSize(layout.window)
      const { scale, x, y } = at(layout, 0)
      expect(size * scale).toBeCloseTo(132, 6)
      expect(layout.logoLeft + size / 2 + x).toBeCloseTo(layout.window.width / 2, 6)
      expect(layout.logoTop + size / 2 + y).toBeCloseTo(layout.window.height / 2, 6)
    }
    expect(at(LAYOUTS.phone, 0).y).toBeCloseTo(123.5, 6)
    expect(at(LAYOUTS.side, 0).y).toBeCloseTo(138.5, 6)
  })

  it("starts there too where the insets put the page's logo off the middle", () => {
    expect(at({ ...LAYOUTS.side, logoLeft: 379 }, 0).x).toBe(20)
  })

  it('ends at the logo of the page', () => {
    for (const layout of Object.values(LAYOUTS)) expect(at(layout, 1)).toEqual({ scale: 1, x: 0, y: 0 })
  })

  it('passes its place by 11.7 on a phone, and never grows smaller than the logo of the page', () => {
    expect(at(LAYOUTS.phone, FARTHEST).y).toBeCloseTo(-11.7, 1)
    expect(at(LAYOUTS.side, FARTHEST).scale).toBe(1)
  })

  it('stops at the safe area at the largest text, where it would pass its place by 27', () => {
    expect(at(LAYOUTS.largest, FARTHEST).y).toBeCloseTo(-24, 1)
  })

  it('comes from above where the logo rests below the middle, and may pass its place there', () => {
    const page = { logoLeft: 135, logoTop: 500, safeTop: 62, size: 132, window: { height: 874, width: 402 } }
    expect(landing(page, 0).y).toBe(-129)
    expect(landing(page, FARTHEST).y).toBeCloseTo(12.2, 1)
  })
})
