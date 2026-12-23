import { blockCount, buildGradeDonutSvg, computeDonutSegments, countSvg, donutCount } from '#map/markers/donut'
import { getGradeColor, UNGRADED_COLOR } from '#theme/colors'
import { describe, expect, it } from 'vitest'

describe('computeDonutSegments', () => {
  it('fills the ring: arcs plus gaps add up to 100', () => {
    const segments = computeDonutSegments(
      new Map([
        [3, 2],
        [12, 1],
      ]),
      4,
    )
    const arcs = segments.reduce((sum, s) => sum + s.length, 0)
    expect(arcs + 2 * segments.length).toBeCloseTo(100)
  })

  it('walks each arc on from where the previous one and its gap ended', () => {
    const [first, second] = computeDonutSegments(
      new Map([
        [3, 1],
        [12, 1],
      ]),
      2,
    )
    expect(first.dashOffset).toBe(125)
    expect(second.dashOffset).toBeCloseTo(125 - first.length - 2)
  })

  it('gives the routes no grade covers the ungraded colour', () => {
    const segments = computeDonutSegments(new Map([[3, 1]]), 3)
    expect(segments.map((s) => s.color)).toEqual([getGradeColor(3), UNGRADED_COLOR])
    expect(segments[1].length).toBeCloseTo(2 * segments[0].length)
  })

  it('draws nothing for an empty summary', () => {
    expect(computeDonutSegments(new Map(), 0)).toEqual([])
  })
})

describe('countSvg', () => {
  it('centres the digits, which reach 0.72 of the font size above their baseline', () => {
    const svg = countSvg('17', { center: 12, color: '#000', fontSize: 10 })
    expect(Number(/ y="([\d.]+)"/.exec(svg)![1])).toBeCloseTo(12 + 3.6)
    expect(svg).not.toContain('baseline')
  })
})

describe('the number in a marker', () => {
  it('shrinks with its length, to stay inside the ring or the circle', () => {
    for (const count of [(text: string) => donutCount(Number(text)), (text: string) => blockCount(text, '#fff')]) {
      expect(count('1234').fontSize).toBeLessThan(count('12').fontSize)
      expect(count('12').fontSize).toBe(count('1').fontSize)
      expect(count('12').text).toBe('12')
    }
  })

  it('is part of the donut, or left to who draws it', () => {
    const { text, ...look } = donutCount(7)
    expect(buildGradeDonutSvg(new Map([[3, 7]]), 7, 32)).toContain(countSvg(text, look))
    expect(buildGradeDonutSvg(new Map([[3, 7]]), 7, 32, false)).not.toContain('<text')
  })
})
