import { describe, expect, it } from 'vitest'
import { NON_CANONICAL_PATH } from '../lines/lines.fixture'
import { routeTopoThumb, toTopoViews } from './mapper'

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
