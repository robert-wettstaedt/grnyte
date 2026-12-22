import { describe, expect, it } from 'vitest'
import { MAP_THEMES, plateSizes } from './look'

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
