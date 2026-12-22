/** What each function draws for a marker, zoom and selection. Colours and sizes are looked at, not tested. */
import { AREA_ZOOMS, blockZooms, PARKING_ZOOMS, SECTOR_ZOOMS } from '@grnyte/shared/map/markers/fade'
import type Point from 'ol/geom/Point'
import { fromExtent } from 'ol/geom/Polygon.js'
import ImageState from 'ol/ImageState'
import { fromLonLat } from 'ol/proj.js'
import type Icon from 'ol/style/Icon'
import type Style from 'ol/style/Style'
import { describe, expect, it, vi } from 'vitest'
import { hullStyle, labelStyle, markerStyle, nameStart, outlineGrowth, type MapLook, type MapMarker } from './styles'

// jsdom has no canvas to measure on.
vi.mock(import('ol/render/canvas.js'), async (original) => ({ ...(await original()), measureTextWidth: () => 80 }))

const base = { at: [12, 49] as [number, number], count: 7, grades: new Map<number, number>(), id: 1, name: 'Name' }
const area: MapMarker = { ...base, key: 'area-1', kind: 'area', zooms: AREA_ZOOMS }
const sector: MapMarker = { ...base, key: 'sector-1', kind: 'sector', zooms: SECTOR_ZOOMS }
const block: MapMarker = { ...base, key: 'block-1', kind: 'block', zooms: blockZooms(SECTOR_ZOOMS, false) }
const crowded: MapMarker = { ...block, room: 16 }
const parking: MapMarker = { ...base, count: 0, key: 'parking-1', kind: 'parking', zooms: PARKING_ZOOMS }

const look = (zoom: number, selected?: string): MapLook => ({ dark: false, primary: 'rgb(1, 2, 3)', selected, zoom })
/** A rectangle whose corners move out diagonally. */
const hullIn = (box: number[]) => {
  const shape = fromExtent(box)
  const out = shape
    .getCoordinates()[0]
    .map(([x, y]): [number, number] => [x === box[0] ? -1 : 1, y === box[1] ? -1 : 1])
  return { out, shape }
}
/** A sector with a hull `across` pixels wide. */
const sized = (across: number, zoom: number): MapMarker => ({
  ...sector,
  hull: hullIn([0, 0, (across * 156_543.034) / 2 ** zoom, 0]),
})

const image = (style: Style) => {
  const icon = style.getImage() as Icon
  const svg = decodeURIComponent(icon.getSrc()!)
  return {
    blocks: icon.getDeclutterMode() === 'obstacle',
    opacity: icon.getOpacity(),
    text: />([^<>]+)<\/text>/.exec(svg)?.[1],
    z: style.getZIndex() ?? 0,
  }
}
const drawn = (marker: MapMarker, zoom: number, selected?: string) =>
  markerStyle(marker, look(zoom, selected)).map(image)
const label = (marker: MapMarker, zoom: number, selected?: string) => labelStyle(marker, look(zoom, selected))[0]

describe('markerStyle', () => {
  it('draws an area until its sectors take over, then nothing', () => {
    expect(drawn(area, 10)).toMatchObject([{ opacity: 1, text: '7' }])
    expect(drawn(area, 11)).toEqual([])
    expect(drawn(sector, 11)).toMatchObject([{ opacity: 1, text: '7' }])
    expect(drawn(sector, 10)).toEqual([])
  })

  it('draws a block as a faint dot at sector zoom and in full with its count from 14', () => {
    const [preview, ...rest] = drawn(block, 12)
    expect(rest).toEqual([])
    expect(preview.text).toBeUndefined()
    expect(preview.opacity).toBeLessThan(1)
    expect(drawn(block, 14)).toMatchObject([{ opacity: 1, text: '7' }])
  })

  it('shows "0" without routes, and "?" where the location is a guess', () => {
    expect(drawn({ ...block, count: 0 }, 14)[0].text).toBe('0')
    expect(drawn({ ...block, estimated: true }, 14)[0].text).toBe('?')
  })

  it('keeps the last look on screen until the picture of the next one has loaded', () => {
    const marker: MapMarker = { ...block, count: 4321 }
    // jsdom loads no pictures.
    const load = (style: Style) => vi.spyOn(style.getImage()!, 'getImageState').mockReturnValue(ImageState.LOADED)
    const [plain] = markerStyle(marker, look(14))
    load(plain)
    markerStyle(marker, look(14))

    const [under, next, ...rest] = markerStyle(marker, look(14, 'block-1'))
    expect(rest).toEqual([])
    expect(under).toBe(plain)
    load(next)
    expect(markerStyle(marker, look(14, 'block-1'))).toEqual([next])
  })

  it('draws a block without room as a dot without a count until its zoom', () => {
    expect(drawn(crowded, 15)).toMatchObject([{ opacity: 1, text: undefined }])
    expect(drawn(crowded, 16)).toMatchObject([{ opacity: 1, text: '7' }])
  })

  it('draws a selected block in full while its neighbours are dots, but not before blocks show', () => {
    expect(drawn(crowded, 14, 'block-1')).toMatchObject([{ opacity: 1, text: '7' }])
    expect(drawn(crowded, 12, 'block-1')[0].text).toBeUndefined()
  })

  it('stacks the selected marker over area, sector, parking, block, dot and preview, in that order', () => {
    const z = (marker: MapMarker, zoom: number, selected?: string) => drawn(marker, zoom, selected)[0].z
    const order = [
      z(block, 14, 'block-1'),
      z(area, 10),
      z(sector, 12),
      z(parking, 14),
      z(block, 14),
      z(crowded, 14),
      z(block, 12),
    ]
    expect(order).toEqual([...order].sort((a, b) => b - a))
    expect(new Set(order).size).toBe(order.length)
  })

  it('keeps names off markers and dots, but not off previews or a marker that is nearly gone', () => {
    expect(drawn(block, 14)[0].blocks).toBe(true)
    expect(drawn(crowded, 14)[0].blocks).toBe(true)
    expect(drawn(block, 12)[0].blocks).toBe(false)
    expect(drawn(sector, 13.8)[0].blocks).toBe(true)
    expect(drawn(sector, 13.95)[0].blocks).toBe(false)
  })
})

describe('hullStyle', () => {
  it('fills a hull that is too small to show an outline, with no lines', () => {
    const styles = hullStyle(sized(5, 14), { ...look(14), dark: true })
    expect(styles).toHaveLength(1)
    expect(styles[0].getStroke()).toBeNull()
    expect(styles[0].getFill()?.getColor()).toEqual(
      hullStyle(sized(50, 14), { ...look(14), dark: true })[1]
        .getStroke()
        ?.getColor(),
    )
  })

  const parts = (marker: MapMarker, zoom: number, selected?: string) => {
    const [style] = hullStyle(marker, look(zoom, selected))
    return { outline: String(style?.getStroke()?.getColor() ?? ''), tint: String(style?.getFill()?.getColor() ?? '') }
  }
  /** The alpha of an `rgba(...)`. */
  const alpha = (color: string) => Number(/,\s*([\d.]+)\)$/.exec(color)?.[1] ?? 0)

  it('keeps the outline and drops the tint once the blocks show', () => {
    expect(alpha(parts(sector, 12).tint)).toBeGreaterThan(0)
    expect(alpha(parts(sector, 14).outline)).toBe(1)
    expect(alpha(parts(sector, 14).tint)).toBe(0)
  })

  it("previews a sector's outline faintly while its area is in full view", () => {
    expect(alpha(parts(sector, 10).outline)).toBeGreaterThan(0)
    expect(alpha(parts(sector, 10).outline)).toBeLessThan(1)
    expect(alpha(parts(sector, 10).tint)).toBe(0)
  })

  it('drops the outline around a single spot once its block shows, unless it is selected', () => {
    const lone = { ...sector, lone: true }
    expect(alpha(parts(lone, 12).outline)).toBe(1)
    expect(hullStyle(lone, look(14))).toEqual([])
    expect(parts(lone, 14, 'sector-1').outline).toBe('rgb(1, 2, 3)')
  })

  it('leaves out a hull that lies under its own marker, until the marker is gone', () => {
    expect(hullStyle(sized(15, 12), look(12))).toEqual([])
    expect(hullStyle(sized(40, 12), look(12))).toHaveLength(1)
    expect(hullStyle(sized(15, 14), look(14))).toHaveLength(1)
  })

  it('draws a faint preview without a shadow', () => {
    expect(hullStyle(sector, { ...look(10), dark: true })).toHaveLength(1)
  })

  it('puts a wider shadow under the outline in dark mode, for light relief', () => {
    expect(hullStyle(sector, look(14))).toHaveLength(1)
    const [shadow, line] = hullStyle(sector, { ...look(14), dark: true })
    expect(shadow.getStroke()!.getWidth()).toBeGreaterThan(line.getStroke()!.getWidth()!)
    expect(shadow.getStroke()!.getColor()).not.toBe(line.getStroke()!.getColor())
  })

  it('shows a selected sector in full where the map zoomed out to fit it', () => {
    expect(parts(sector, 10, 'sector-1')).toEqual(parts(sector, 12, 'sector-1'))
    expect(drawn(sector, 10, 'sector-1')).toMatchObject([{ opacity: 1, text: '7' }])
    expect(label(sector, 10, 'sector-1')).toBeDefined()
    expect(drawn(sector, 10)).toEqual([])
  })

  it('draws the selected outline in the primary colour', () => {
    expect(parts(sector, 12, 'sector-1').outline).toBe('rgb(1, 2, 3)')
    expect(parts(sector, 15, 'sector-1').outline).toBe('rgb(1, 2, 3)')
    expect(parts(sector, 12, 'sector-2').outline).not.toBe('rgb(1, 2, 3)')
  })
})

describe('labelStyle', () => {
  it("shows a block's name from 15, a selected one's from 14, and a dot's never", () => {
    expect(label(block, 14)).toBeUndefined()
    expect(label(block, 15).getText()?.getText()).toBe('Name')
    expect(label(block, 14, 'block-1').getText()?.getText()).toBe('Name')
    expect(label(crowded, 15)).toBeUndefined()
    expect(label(crowded, 16)).toBeDefined()
  })

  it('keeps the name of an area or sector after its marker is gone, not before it shows', () => {
    expect(label(sector, 10)).toBeUndefined()
    expect(label(sector, 11)).toBeDefined()
    expect(label(sector, 17)).toBeDefined()
  })

  it('gives way in the order selected, parking, block, sector, area', () => {
    const order = [label(area, 15, 'area-1'), label(parking, 15), label(block, 15), label(sector, 15), label(area, 15)]
    const z = order.map((style) => style.getZIndex()!)
    expect(z).toEqual([...z].sort((a, b) => b - a))
    expect(new Set(z).size).toBe(z.length)
    expect(order.map((style) => style.getText()?.getDeclutterMode())).toEqual([
      'obstacle',
      'declutter',
      'declutter',
      'declutter',
      'declutter',
    ])
  })

  it.each([false, true])('starts below its own marker, shadow and ring included, or it hides (dark: %s)', (dark) => {
    const themed = (zoom: number, selected?: string) => ({ ...look(zoom, selected), dark })
    const half = (marker: MapMarker, zoom: number, selected?: string) => {
      const svg = decodeURIComponent((markerStyle(marker, themed(zoom, selected))[0].getImage() as Icon).getSrc()!)
      return Number(/width="([\d.]+)"/.exec(svg)![1]) / 2
    }
    for (const [marker, zoom, selected] of [
      [area, 10, undefined],
      [sector, 12, undefined],
      [block, 15, undefined],
      [parking, 15, undefined],
      [block, 15, 'block-1'],
    ] as const) {
      const text = labelStyle(marker, themed(zoom, selected))[0].getText()!
      // OpenLayers counts the halo as part of the name's box.
      const top = text.getOffsetY() - text.getStroke()!.getWidth()!
      expect(top).toBeGreaterThan(half(marker, zoom, selected))
    }
  })

  it('always draws a name that was given a side, starting on that side of its marker', () => {
    const on = (side: 'above' | 'below' | 'left' | 'right') => labelStyle(sector, look(13), side)[0].getText()!
    for (const side of ['above', 'below', 'left', 'right'] as const) {
      expect(on(side).getDeclutterMode()).toBe('obstacle')
    }
    expect(on('above').getOffsetY()).toBeLessThan(0)
    expect(on('below').getOffsetY()).toBeGreaterThan(0)
    expect(on('left').getOffsetX()).toBeLessThan(0)
    expect(on('right').getOffsetX()).toBeGreaterThan(0)
  })

  it.each(['above', 'below'] as const)('starts a name %s past the outline that would run through it', (side) => {
    const [x, y] = fromLonLat(area.at)
    const PIXEL = 152.874 // Metres at zoom 10.
    /** An area whose outline draws `edge` pixels from its centre, without what the outline grows by. */
    const start = (edge: number) => {
      const reach = edge * PIXEL
      return nameStart({ ...area, hull: hullIn([x - reach, y - reach, x + reach, y + reach]) }, look(10), side)
    }
    const plain = nameStart(area, look(10), side)
    const grown = outlineGrowth(area, look(10))
    const crossing = plain + 8
    expect(start(crossing - grown)).toBeGreaterThan(crossing)
    expect(start(200)).toBe(plain)
    expect(start(5)).toBe(plain)
  })

  it('lays a name out for the zoom the map comes to rest on, because nothing is drawn again there', () => {
    const [x, y] = fromLonLat(sector.at)
    const wide = { ...sector, hull: hullIn([x - 900, y - 900, x + 900, y + 900]) }
    const offset = (zoom: number) => label(wide, zoom).getText()!.getOffsetY()
    expect(offset(12.7)).toBe(offset(12))
    expect(offset(12.99)).toBe(offset(13))
    expect(offset(12)).not.toBe(offset(13))
  })

  it('keeps a name off its own marker while both fade in', () => {
    expect(label(sector, 10.9).getText()!.getOffsetY()).toBe(label(sector, 11).getText()!.getOffsetY())
  })

  it("moves the open sector's name below its outline once the marker is gone, off its own blocks", () => {
    const [x, y] = fromLonLat([12, 48])
    const open = { ...sector, hull: hullIn([x - 5000, y, x + 5000, y + 300_000]) }
    const at = (zoom: number, selected?: string) =>
      (label(open, zoom, selected).getGeometry() as null | Point)?.getCoordinates()
    expect(at(14, 'sector-1')).toEqual([x, y])
    expect(label(open, 14, 'sector-1').getText()!.getOffsetY()).toBeGreaterThan(0)
    expect(at(12, 'sector-1')).toBeUndefined()
    expect(at(14)).toBeUndefined()
  })

  it('moves the name to the middle of the outline once the marker is gone', () => {
    expect(label(sector, 14).getText()!.getOffsetY()).toBe(0)
  })
})
