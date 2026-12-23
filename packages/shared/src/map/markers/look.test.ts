import { describe, expect, it } from 'vitest'
import { MAP_THEMES, plateLayers, plateOf, plateSizes, type MapTheme } from './look'

/** Forest as the base map draws it in each theme, and relief shading, which stays light in both. */
const FOREST = { dark: '#2f3a2f', light: '#add19e' }
const RELIEF = '#c8c8c8'

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const value = parseInt(hex.slice(i, i + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const contrast = (a: string, b: string) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (high + 0.05) / (low + 0.05)
}

describe('MAP_THEMES', () => {
  it.each(['dark', 'light'] as const)('sets a %s count apart from its block', (name) => {
    const { block, blockText } = MAP_THEMES[name]
    expect(contrast(block, blockText)).toBeGreaterThanOrEqual(4.5)
  })

  it('sets a light block and outline apart from the map and a relief', () => {
    const { block, hullOutline, markerOutline } = MAP_THEMES.light
    expect(contrast(block, markerOutline)).toBeGreaterThanOrEqual(3)
    for (const color of [block, hullOutline])
      for (const ground of [FOREST.light, RELIEF]) expect(contrast(color, ground)).toBeGreaterThanOrEqual(3)
  })

  it('sets a dark theme block apart by its edge on the dark map, and by its fill on a relief', () => {
    const { block, hullOutline, markerOutline, parking, parkingOutline } = MAP_THEMES.dark
    for (const edge of [markerOutline, parkingOutline, hullOutline])
      expect(contrast(edge, FOREST.dark)).toBeGreaterThanOrEqual(3)
    for (const fill of [block, parking]) expect(contrast(fill, RELIEF)).toBeGreaterThanOrEqual(3)
  })

  it('draws no white edge in the dark theme, where it reads as a heavy ring', () => {
    const { donutOutline, markerOutline, parkingOutline } = MAP_THEMES.dark
    expect(donutOutline).toBeUndefined()
    for (const edge of [markerOutline, parkingOutline]) expect(contrast(edge, '#ffffff')).toBeGreaterThanOrEqual(2)
  })
})

describe('plateSizes', () => {
  it('adds the outline, and the shadow only where the theme has one', () => {
    expect(plateSizes(24, undefined, false)).toEqual({ edged: 27, inner: 24, rim: 27, scale: 1, total: 27 })
    expect(plateSizes(24, '#000', false).total).toBe(33)
  })

  it('grows a selected marker and puts the ring in place of the outline', () => {
    expect(plateSizes(20, undefined, true)).toEqual({ edged: 29, inner: 26, rim: 36, scale: 1.3, total: 36 })
  })
})

describe('plateLayers', () => {
  const colours = (theme: MapTheme, ring?: string) =>
    plateLayers(theme, plateOf('block', theme), ring).layers.map(({ color }) => color)

  it('stacks the outline and the fill, on a shadow where the theme has one', () => {
    const { dark, light } = MAP_THEMES
    expect(colours(light)).toEqual([light.markerOutline, light.block])
    expect(colours(dark)).toEqual([...Array.from({ length: 4 }, () => dark.shadow), dark.markerOutline, dark.block])
  })

  it('puts the ring under all of it, in place of the outline where the theme has a shadow', () => {
    const { dark, light } = MAP_THEMES
    expect(colours(light, 'red')).toEqual(['red', light.markerOutline, light.block])
    expect(colours(dark, 'red').slice(-2)).toEqual(['red', dark.block])
  })

  it('keeps every layer inside the image, around one middle', () => {
    for (const theme of Object.values(MAP_THEMES)) {
      for (const kind of ['area', 'block', 'dot', 'parking', 'sector'] as const) {
        for (const ring of [undefined, 'red']) {
          const { layers, total } = plateLayers(theme, plateOf(kind, theme), ring)
          for (const { side, x, y } of layers) {
            expect(x + side / 2).toBeCloseTo(total / 2)
            expect(Math.min(x, y)).toBeGreaterThanOrEqual(0)
            expect(y + side).toBeLessThanOrEqual(total + 1e-9)
          }
        }
      }
    }
  })
})
