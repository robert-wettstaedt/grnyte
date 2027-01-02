import { insertSpots, sharedHolds } from '#topo/editor/marks'
import type { TopoPoint } from '#topo/path'
import { expect, it } from 'vitest'

const point = (type: TopoPoint['type'], x: number, y: number): TopoPoint => ({ id: `${type}-${x}`, type, x, y })

it('offers a point in the middle of each stretch of the climb, none between two starts', () => {
  const points = [point('start', 0.1, 0.8), point('start', 0.3, 0.8), point('middle', 0.5, 0.4), point('top', 0.5, 0.2)]

  const spots = insertSpots(points)

  expect(spots.map(({ afterId }) => afterId)).toEqual(['start-0.3', 'middle-0.5'])
  expect(spots[0].x).toBeCloseTo(0.4)
  expect(spots[0].y).toBeCloseTo(0.6)
})

it('offers none on a line of one point', () => {
  expect(insertSpots([point('start', 0.1, 0.8)])).toEqual([])
})

it('finds each place with more than one point once, to four decimals', () => {
  const lines = [
    { points: [point('start', 0.1, 0.8), point('middle', 0.3, 0.5), point('top', 0.5, 0.2)] },
    { points: [point('start', 0.10001, 0.8), point('middle', 0.301, 0.5), point('top', 0.6, 0.2)] },
  ]

  expect(sharedHolds(lines)).toEqual([{ x: 0.1, y: 0.8 }])
})
