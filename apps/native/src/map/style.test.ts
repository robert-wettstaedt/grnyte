import { describe, expect, it } from 'vitest'
import { baseStyle } from './style'

const raster = (dark: boolean) => baseStyle(dark).layers.find((layer) => layer.type === 'raster')

describe('baseStyle', () => {
  it('draws the OSM raster tiles at 256 px up to zoom 19, with no attribution for MapLibre to render', () => {
    expect(baseStyle(false).sources).toEqual({
      osm: { maxzoom: 19, tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, type: 'raster' },
    })
  })

  it('leaves the tiles as they are in light appearance', () => {
    expect(raster(false)?.paint).toBeUndefined()
  })

  it('inverts brightness, turns the hue back and lowers saturation in dark appearance', () => {
    const paint = raster(true)?.paint as Record<string, number>
    expect(paint['raster-brightness-min']).toBeGreaterThan(paint['raster-brightness-max'])
    expect(paint['raster-hue-rotate']).toBe(180)
    expect(paint['raster-saturation']).toBeLessThan(0)
  })

  it('paints a different empty map per appearance, below the tiles', () => {
    const [light, dark] = [baseStyle(false).layers[0], baseStyle(true).layers[0]]
    expect(light.type).toBe('background')
    expect(light.paint).not.toEqual(dark.paint)
  })

  it('names the glyphs for marker names only where a map has them', () => {
    expect(baseStyle(false).glyphs).toBeUndefined()
    expect(baseStyle(true, 'file:///glyphs/{fontstack}/{range}.pbf').glyphs).toBe(
      'file:///glyphs/{fontstack}/{range}.pbf',
    )
  })
})
