import type { MapLayer } from '@grnyte/shared/map/layers/stored'
import { describe, expect, it } from 'vitest'
import { layerEntries } from './entries'

const layer = (name: string, extra: Partial<MapLayer> = {}) =>
  ({ name, type: 'template', url: `https://a.test/${name}`, ...extra }) as MapLayer
/** Inside Tyrol, zoomed in. */
const VIEW = { bounds: [11, 47, 11.1, 47.1] as [number, number, number, number], zoom: 15 }

const inView = (extra: Partial<MapLayer>, view = VIEW) => layerEntries([layer('a', extra)], view)[1].inView

describe('layerEntries', () => {
  it('lists the basemap first, the region layers as they are stacked, the markers last', () => {
    expect(layerEntries([layer('Relief'), layer('Slope')], VIEW).map(({ kind, label }) => [kind, label])).toEqual([
      ['osm', 'OpenStreetMap'],
      ['region', 'Relief'],
      ['region', 'Slope'],
      ['markers', 'Markers'],
    ])
  })

  it('tells two layers of one name apart by their address', () => {
    const [, a, b] = layerEntries([layer('Relief'), layer('Relief', { url: 'https://b.test/' })], VIEW)
    expect(a.key).not.toBe(b.key)
  })

  it('has a layer in view where its coverage touches the map', () => {
    expect(inView({ bounds: [10, 46, 13, 48] })).toBe(true)
    expect(inView({ bounds: [11.05, 47.05, 13, 48] })).toBe(true)
    expect(inView({ bounds: [12, 46, 13, 48] })).toBe(false)
    expect(inView({ bounds: [10, 48, 13, 49] })).toBe(false)
    expect(inView({})).toBe(true)
  })

  it('has a layer in view from its first zoom on', () => {
    expect(inView({ minZoom: 15 })).toBe(true)
    expect(inView({ minZoom: 16 })).toBe(false)
  })

  it('has everything in view while the map has not said where it is', () => {
    expect(layerEntries([layer('a', { minZoom: 16 })], undefined).every((entry) => entry.inView)).toBe(true)
  })
})
