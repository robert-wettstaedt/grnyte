import { describe, expect, it } from 'vitest'
import { NON_CANONICAL_PATH } from '../lines/lines.fixture'
import type { TopoView } from './dto'
import { convertPathToPoints, routeTopoThumb, selectTopoForRoute, toTopoViews } from './mapper'

describe('convertPathToPoints', () => {
  it('parses start + top and drops the Z marker', () => {
    const points = convertPathToPoints('M765,688 L767,135 Z')
    expect(points.map((p) => p.type)).toEqual(['start', 'top'])
    expect(points[0]).toMatchObject({ x: 765, y: 688 })
    expect(points[1]).toMatchObject({ x: 767, y: 135 })
  })

  it('returns [] for an empty path', () => {
    expect(convertPathToPoints('   ')).toEqual([])
  })
})

describe('selectTopoForRoute', () => {
  const line = (id: number, routeId: number, path: string): TopoView['lines'][number] => ({
    gradeFk: undefined,
    id,
    name: '',
    path,
    points: convertPathToPoints(path),
    routeId,
    topType: 'top',
  })

  it('picks the topo where the route line has the most points', () => {
    const views: TopoView[] = [
      { id: 1, imagePath: 'a', lines: [line(10, 5, 'M0,0 L1,1')] },
      { id: 2, imagePath: 'b', lines: [line(20, 5, 'M0,0 L1,1 L2,2')] },
    ]
    expect(selectTopoForRoute(views, 5)?.view.id).toBe(2)
  })

  it('returns undefined when no topo has the route', () => {
    const views: TopoView[] = [{ id: 1, imagePath: 'a', lines: [line(10, 5, 'M0,0 L1,1')] }]
    expect(selectTopoForRoute(views, 99)).toBeUndefined()
  })
})

describe('routeTopoThumb', () => {
  it('picks the most complete line and its image, skipping undrawn/imageless rows', () => {
    const thumb = routeTopoThumb([
      { path: '', topo: { file: { path: 'blank' } } },
      { path: 'M0,0 L1,1', topo: { file: { path: 'short' } } },
      { path: 'M0,0 L1,1 L2,2', topo: { file: { path: 'long' } } },
      { path: 'M0,0 L1,1 L2,2 L3,3', topo: { file: { path: null } } },
    ])
    expect(thumb).toMatchObject({ imagePath: 'long' })
    expect(thumb?.points).toHaveLength(3)
  })

  it('returns undefined when the route is on no topo', () => {
    expect(routeTopoThumb([])).toBeUndefined()
  })
})

describe('toTopoViews', () => {
  it('carries each line’s stored path text as synced, which a save’s `was` hashes', () => {
    const block = {
      routes: [{ id: 4, name: 'Karma', userGradeFk: null }],
      topos: [
        {
          file: { createdBy: 1, height: 10, path: 'topo.jpg', width: 10 },
          id: 9,
          routes: [{ id: 1, path: NON_CANONICAL_PATH, routeFk: 4, topType: 'top' }],
        },
      ],
    } as unknown as Parameters<typeof toTopoViews>[0]

    expect(toTopoViews(block)[0].lines[0].path).toBe(NON_CANONICAL_PATH)
  })
})
