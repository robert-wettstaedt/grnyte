import { gradeCounts } from '#entities/logbook/ascent/summary/grades'
import type { AscentType } from '#entities/logbook/ascent/summary/status'
import { describe, expect, it } from 'vitest'

const ascent = (routeFk: number, type: AscentType, routeGradeFk?: number) => ({ routeFk, routeGradeFk, type })

const sample = [
  ascent(1, 'attempt', 5),
  ascent(1, 'redpoint', 5), // route 1 sent at grade 5
  ascent(2, 'flash', 8), // route 2 flashed at grade 8
  ascent(3, 'attempt', 3), // route 3 only attempted (not a send)
  ascent(4, 'redpoint'), // route 4 sent but ungraded
]

describe('gradeCounts', () => {
  it('buckets each sent route once by its community grade', () => {
    expect(gradeCounts(sample, false)).toEqual(
      new Map([
        [5, 1],
        [8, 1],
      ]),
    )
  })

  it('flashOnly keeps only flashed routes', () => {
    expect(gradeCounts(sample, true)).toEqual(new Map([[8, 1]]))
  })

  it('counts a route that was flashed and repeated among the sends, not among the flashes', () => {
    const repeated = [ascent(1, 'flash', 5), ascent(1, 'repeat', 5)]
    expect(gradeCounts(repeated, false)).toEqual(new Map([[5, 1]]))
    expect(gradeCounts(repeated, true)).toEqual(new Map())
  })
})
