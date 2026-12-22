import * as fades from '@grnyte/shared/map/markers/fade'
import { fade, type FadedElement, type Zooms } from '@grnyte/shared/map/markers/fade'
import { describe, expect, it } from 'vitest'
import { bandOf, drawnRange, noPadding, onZoom, solidRange, toNative, toShared } from './bands'

const ALL: Zooms[] = [
  ...Object.values(fades).filter((value): value is Zooms => typeof value === 'object'),
  fades.blockZooms(fades.SECTOR_ZOOMS, false),
  fades.blockZooms(fades.CROWDED_SECTOR_ZOOMS, true),
  // A dot: from block zoom until its marker has room.
  { fullFrom: 14, handover: 16.5 },
  { fullFrom: 17.5 },
]
const ELEMENTS: FadedElement[] = ['label', 'marker', 'outline', 'preview', 'tint']

/** What MapLibre draws for an `interpolate` on zoom, or for a plain number. */
function valueAt(expression: unknown, nativeZoom: number): number {
  if (typeof expression === 'number') return expression
  const [name, curve, input, ...stops] = expression as [string, unknown, unknown, ...number[]]
  expect([name, curve, input]).toEqual(['interpolate', ['linear'], ['zoom']])
  const pairs = stops.flatMap((zoom, i) => (i % 2 === 0 ? [[zoom, stops[i + 1]]] : []))
  expect(pairs.map(([zoom]) => zoom)).toEqual([...new Set(pairs.map(([zoom]) => zoom))].sort((a, b) => a - b))
  if (nativeZoom <= pairs[0][0]) return pairs[0][1]
  const next = pairs.findIndex(([zoom]) => zoom >= nativeZoom)
  if (next === -1) return pairs.at(-1)![1]
  const [[z0, v0], [z1, v1]] = [pairs[next - 1], pairs[next]]
  return v0 + ((v1 - v0) * (nativeZoom - z0)) / (z1 - z0)
}

describe('onZoom', () => {
  it('draws what fade says at every eighth of a zoom level, for every kind of shape', () => {
    expect(ALL.length).toBeGreaterThan(10)
    for (const zooms of ALL) {
      for (const element of ELEMENTS) {
        const expression = onZoom(zooms, (zoom) => 0.5 * fade(element, zoom, zooms))
        for (let zoom = 1; zoom <= 22; zoom += 0.125) {
          expect(valueAt(expression, toNative(zoom)), `${element} ${JSON.stringify(zooms)} at ${zoom}`).toBeCloseTo(
            0.5 * fade(element, zoom, zooms),
            6,
          )
        }
      }
    }
  })

  it('is a plain number where nothing changes', () => {
    expect(onZoom({ fullFrom: 0 }, (zoom) => fade('outline', zoom, { fullFrom: 0 }))).toBe(1)
  })
})

describe('zoom', () => {
  it('counts MapLibre zooms one less than the shared rules', () => {
    expect(toNative(14)).toBe(13)
    expect(toShared(toNative(11.25))).toBe(11.25)
  })
})

describe('bandOf', () => {
  it('is the same for shapes that fade alike, and holds no dot', () => {
    expect(bandOf({ fullFrom: 11, handover: 14, previewFrom: 0 })).toBe(bandOf({ ...fades.SECTOR_ZOOMS }))
    expect(bandOf(fades.SECTOR_ZOOMS)).not.toBe(bandOf(fades.CROWDED_SECTOR_ZOOMS))
    expect(bandOf({ fullFrom: 14.5 })).not.toContain('.')
    expect(bandOf({ fullFrom: 14.5 })).not.toBe(bandOf({ fullFrom: 14 }))
  })
})

describe('layer ranges', () => {
  it('keeps a drawn layer in range half a level past both fades', () => {
    expect(drawnRange(fades.SECTOR_ZOOMS)).toEqual({ maxzoom: toNative(14.5), minzoom: toNative(10.25) })
    expect(drawnRange({ fullFrom: 0 })).toEqual({ maxzoom: 24, minzoom: 0 })
  })

  it('keeps names away from the middle of a swap to the middle of the next', () => {
    expect(solidRange(fades.SECTOR_ZOOMS)).toEqual({ maxzoom: toNative(13.875), minzoom: toNative(10.875) })
    expect(solidRange({ fullFrom: 0 })).toEqual({ maxzoom: 24, minzoom: 0 })
  })
})

describe('noPadding', () => {
  it('is a list for Android and a number elsewhere, as each map stops on the other form', () => {
    expect(noPadding('android')).toEqual(['literal', [0]])
    expect(noPadding('ios')).toBe(0)
  })
})
