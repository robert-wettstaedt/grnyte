import { fromMercator } from '@grnyte/shared/geo/mercator'
import { SECTOR_ZOOMS } from '@grnyte/shared/map/markers/fade'
import { hullOf, hullPad, type LonLat } from '@grnyte/shared/map/markers/hull'
import { describe, expect, it } from 'vitest'
import type { Place } from '../places/places'
import { pointAt } from './names'
import { tappedPlace } from './tap'

const ORIGIN: LonLat = [10, 50]

/** The position `x`, `y` points right and down of the origin at `zoom`. */
const off = (x: number, y: number, zoom: number): LonLat => {
  const [ox, oy] = pointAt(ORIGIN, zoom)
  const metres = (2 * Math.PI * 6378137) / 256 / 2 ** zoom
  return fromMercator([(ox + x) * metres, -(oy + y) * metres])
}

const block = (id: number, at: LonLat, more: Partial<Place> = {}): Place => ({
  at,
  count: 3,
  grades: new Map(),
  id,
  key: `block-${id}`,
  kind: 'block',
  name: `Block ${id}`,
  room: 14,
  zooms: { fullFrom: 14, previewFrom: 11 },
  ...more,
})

const sector: Place = {
  at: ORIGIN,
  count: 3,
  grades: new Map(),
  hull: hullOf([ORIGIN], hullPad('sector')),
  id: 9,
  key: 'area-9',
  kind: 'sector',
  name: 'Sector',
  zooms: SECTOR_ZOOMS,
}

const tap = (places: Place[], finger: LonLat, zoom: number, names: string[] = []) =>
  tappedPlace(places, { finger, names, zoom })?.key

describe('tappedPlace', () => {
  it('opens a block 24 points wide from 15 points off its centre', () => {
    expect(tap([block(1, ORIGIN)], off(15, 0, 16), 16)).toBe('block-1')
    expect(tap([block(1, ORIGIN)], off(23, 0, 16), 16)).toBeUndefined()
  })

  it('gives the tap to the nearer centre where a dot is in reach', () => {
    const places = [block(1, ORIGIN), block(2, off(20, 0, 16), { room: 18 })]
    expect(tap(places, off(14, 0, 16), 16)).toBe('block-2')
    expect(tap(places, off(6, 0, 16), 16)).toBe('block-1')
  })

  it('opens a sector from inside its outline in full view, and nothing once it has handed over', () => {
    expect(tap([sector], off(0, 3, 12), 12)).toBe('area-9')
    expect(tap([sector, block(1, off(300, 0, 15))], off(40, 0, 15), 15)).toBeUndefined()
  })

  it('takes no tap for a preview', () => {
    expect(tap([block(1, ORIGIN)], ORIGIN, 12)).toBeUndefined()
  })

  it('lets a name win over a marker that only its tap area reaches, but not over one under the finger', () => {
    const places = [block(1, ORIGIN), block(2, off(60, 0, 16))]
    expect(tap(places, off(18, 0, 16), 16, ['block-2'])).toBe('block-2')
    expect(tap(places, off(5, 0, 16), 16, ['block-2'])).toBe('block-1')
  })

  it('opens what a name names once its marker has handed over', () => {
    expect(tap([sector], off(500, 500, 15), 15, ['area-9'])).toBe('area-9')
  })
})
