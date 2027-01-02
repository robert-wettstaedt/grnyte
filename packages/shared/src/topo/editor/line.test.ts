import { dropAdjacentRepeats, insertByType, type EditLine } from '#topo/editor/line'
import type { TopoPoint } from '#topo/path'
import { expect, it } from 'vitest'

const point = (type: TopoPoint['type'], x: number): TopoPoint => ({ id: `${type}-${x}`, type, x, y: 0.5 })

function lineOf(...points: TopoPoint[]): EditLine {
  const line: EditLine = { points: [], routeFk: 1, topType: 'top' }
  for (const next of points) insertByType(line, next)
  return line
}
const ids = (line: EditLine) => line.points.map(({ id }) => id)

it('keeps starts first and the top last, whatever comes when', () => {
  const line = lineOf(point('top', 0.9), point('middle', 0.5), point('start', 0.1), point('middle', 0.6))

  expect(ids(line)).toEqual(['start-0.1', 'middle-0.5', 'middle-0.6', 'top-0.9'])
})

it('takes no third start, and a second top in place of the first', () => {
  const starts = [point('start', 0.1), point('start', 0.2), point('start', 0.3)]
  const line = lineOf(...starts, point('top', 0.8), point('top', 0.9))

  expect(ids(line)).toEqual(['start-0.1', 'start-0.2', 'top-0.9'])
})

it('drops a point on the one before it, and keeps the top of the two', () => {
  const kept = dropAdjacentRepeats([point('start', 0.1), point('middle', 0.5), point('middle', 0.9), point('top', 0.9)])

  expect(kept.map(({ id }) => id)).toEqual(['start-0.1', 'middle-0.5', 'top-0.9'])
})
