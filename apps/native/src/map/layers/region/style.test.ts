import type { MapLayer } from '@grnyte/shared/map/layers/stored'
import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { describe, expect, it } from 'vitest'
import { baseStyle } from '../../style'

const WMS: MapLayer = {
  attributions: ['<b>Survey</b>'],
  bounds: [10.08, 46.62, 13.03, 47.78],
  minZoom: 14,
  name: 'Relief',
  opacity: 0.7,
  params: { LAYERS: 'relief' },
  type: 'wms',
  url: 'https://wms.example.com/service',
}
const TEMPLATE: MapLayer = {
  maxZoom: 15,
  name: 'Slope',
  type: 'template',
  url: 'https://gis.example.com/export?bbox={bbox-epsg-3857}&f=image',
}

const style = baseStyle(false, { regionLayers: [WMS, TEMPLATE] })

describe('baseStyle with region layers', () => {
  it('draws them above the basemap in the order they came', () => {
    expect(style.layers.map(({ id }) => id)).toEqual(['empty', 'osm', 'region-0', 'region-1'])
    expect(validateStyleMin(style)).toEqual([])
  })

  it('asks for a WMS layer by box, only where it has data', () => {
    expect(style.sources['region-0']).toMatchObject({
      bounds: [10.08, 46.62, 13.03, 47.78],
      tileSize: 256,
      type: 'raster',
    })
    const [tile] = (style.sources['region-0'] as { tiles: string[] }).tiles
    expect(tile).toMatch(/^https:\/\/wms\.example\.com\/service\?/)
    expect(tile).toContain('LAYERS=relief')
    expect(tile).toContain('BBOX={bbox-epsg-3857}')
  })

  it('asks for a template layer by its own address, everywhere, down to its last zoom', () => {
    expect(style.sources['region-1']).toEqual({ maxzoom: 15, tiles: [TEMPLATE.url], tileSize: 256, type: 'raster' })
  })

  it('shows a layer from its first zoom, which MapLibre counts one lower, at its opacity and without a fade', () => {
    expect(style.layers[2]).toMatchObject({ minzoom: 13, paint: { 'raster-fade-duration': 0, 'raster-opacity': 0.7 } })
    expect(style.layers[3]).not.toHaveProperty('minzoom')
    expect(style.layers[3]).toMatchObject({ paint: { 'raster-opacity': 1 } })
  })

  it('asks for no tile above its first zoom, where MapLibre looks for a stand-in when one fails', () => {
    expect(style.sources['region-0']).toMatchObject({ minzoom: 14 })
    const { sources } = baseStyle(false, { regionLayers: [{ ...WMS, maxZoom: 12, minZoom: 14.5 }] })
    expect(sources['region-0']).toMatchObject({ maxzoom: 12, minzoom: 12 })
  })

  it('shows a layer from zoom 0 at every zoom', () => {
    const [, , layer] = baseStyle(false, { regionLayers: [{ ...WMS, minZoom: 0 }] }).layers
    expect(layer).toMatchObject({ minzoom: 0 })
  })

  it('never hands MapLibre a credit, which it would render as HTML', () => {
    expect(JSON.stringify(style)).not.toContain('Survey')
  })

  it('holds a last zoom to the deepest MapLibre asks for', () => {
    const { sources } = baseStyle(false, { regionLayers: [{ ...TEMPLATE, maxZoom: 28 }] })
    expect(sources['region-0']).toMatchObject({ maxzoom: 22 })
  })

  it('asks over https where the address says http: phones refuse plain http', () => {
    const { sources } = baseStyle(false, { regionLayers: [{ ...WMS, url: 'http://wms.example.com/service' }] })
    expect((sources['region-0'] as { tiles: string[] }).tiles[0]).toMatch(/^https:\/\/wms/)
  })

  it('leaves the layers as they are in dark appearance', () => {
    expect(baseStyle(true, { regionLayers: [WMS] }).layers[2]).toEqual(style.layers[2])
  })
})
