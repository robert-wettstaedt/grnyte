import { bestTopo } from '#topo/best'
import { convertPathToPoints } from '#topo/path'
import { expect, it } from 'vitest'

const topo = (id: number, routeId: number, path: string) => ({
  id,
  lines: [{ points: convertPathToPoints(path), routeId }],
})

it('is the one where the line of the route has the most points', () => {
  const topos = [topo(1, 5, 'M0,0 L1,1'), topo(2, 5, 'M0,0 L1,1 L2,2'), topo(3, 9, 'M0,0 L1,1 L2,2 L3,3')]
  expect(bestTopo(topos, 5)?.view.id).toBe(2)
  expect(bestTopo(topos, 5)?.line.points).toHaveLength(3)
})

it('is the first of two that draw it alike', () => {
  expect(bestTopo([topo(1, 5, 'M0,0 L1,1'), topo(2, 5, 'M0,0 L2,2')], 5)?.view.id).toBe(1)
})

it('is none for a route that no topo draws', () => {
  expect(bestTopo([topo(1, 5, 'M0,0 L1,1')], 99)).toBeUndefined()
})
