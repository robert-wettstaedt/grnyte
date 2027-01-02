import { nearestWithin, toleranceOf } from '#topo/editor/snap'
import type { TopoPoint } from '#topo/path'
import { expect, it } from 'vitest'

const point = (id: string, x: number, y: number): TopoPoint => ({ id, type: 'middle', x, y })

it('reaches as far on the screen in both directions, whatever the shape of the photo', () => {
  // 24 px on a photo 200 wide and 400 high, drawn at twice its size.
  const reach = toleranceOf(24, 2, { height: 400, width: 200 })
  const points = [point('a', 0.5, 0.5)]
  const at = (dx: number, dy: number) => nearestWithin(points, 0.5 + dx / 400, 0.5 + dy / 800, reach)?.id

  expect([at(23, 0), at(0, 23)]).toEqual(['a', 'a'])
  expect([at(25, 0), at(0, 25), at(20, 20)]).toEqual([undefined, undefined, undefined])
})

it('takes the nearest of two points', () => {
  const points = [point('near', 0.52, 0.5), point('far', 0.45, 0.5)]

  expect(nearestWithin(points, 0.5, 0.5, { x: 0.1, y: 0.1 })?.id).toBe('near')
})

it('reaches nothing before the photo has a size', () => {
  const reach = toleranceOf(24, 1, { height: 0, width: 0 })

  expect(nearestWithin([point('a', 0.5, 0.5)], 0.5, 0.5, reach)).toBeUndefined()
})
