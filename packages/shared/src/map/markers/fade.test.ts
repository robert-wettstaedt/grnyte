import {
  AREA_ZOOMS,
  blockZooms,
  CROWDED_SECTOR_ZOOMS,
  CROWDED_TOP_AND_USUAL_ZOOMS,
  CROWDED_USUAL_ZOOMS,
  fade,
  fadeStep,
  inFullView,
  nameZoom,
  PARKING_ZOOMS,
  ROOT_SECTOR_ZOOMS,
  SECTOR_ZOOMS,
  sectorBlockZooms,
  showsName,
} from '#map/markers/fade'
import { describe, expect, it } from 'vitest'

describe('fade', () => {
  it('has finished every swap at its own zoom, where the web view rests', () => {
    const block = blockZooms(SECTOR_ZOOMS, false)
    for (const [zoom, parent, child] of [
      [11, AREA_ZOOMS, SECTOR_ZOOMS],
      [13, CROWDED_USUAL_ZOOMS, CROWDED_SECTOR_ZOOMS],
      [14, SECTOR_ZOOMS, block],
    ] as const) {
      expect(fade('marker', zoom, child)).toBe(1)
      expect(inFullView(zoom, child)).toBe(true)
      expect(fade('marker', zoom, parent)).toBe(0)
      expect(inFullView(zoom, parent)).toBe(false)
    }
  })

  it('draws a block without room in full from its room zoom', () => {
    expect(fade('marker', 15, { fullFrom: 15 })).toBe(1)
    expect(fade('marker', 20, { fullFrom: 20 })).toBe(1)
    expect(fade('marker', 14.75, { fullFrom: 15 })).toBe(0)
  })

  it('keeps an outline and its name at full opacity from fullFrom on, past the handover', () => {
    for (const zoom of [11, 14, 15, 18]) {
      expect(fade('outline', zoom, SECTOR_ZOOMS)).toBe(1)
      expect(fade('label', zoom, SECTOR_ZOOMS)).toBe(1)
    }
    expect(fade('outline', 10.75, SECTOR_ZOOMS)).toBe(0)
  })

  it('swaps parent and child within the quarter zoom level before the handover', () => {
    expect(fade('tint', 10.75, AREA_ZOOMS)).toBe(1)
    expect(fade('marker', 10.875, AREA_ZOOMS)).toBeCloseTo(0.5)
    expect(fade('tint', 11, AREA_ZOOMS)).toBe(0)
  })

  it('hides a child marker until its parent starts to hand over', () => {
    expect(fade('marker', 10.75, SECTOR_ZOOMS)).toBe(0)
    expect(fade('marker', 13.7, blockZooms(SECTOR_ZOOMS, false))).toBe(0)
    expect(fade('preview', 13.7, blockZooms(SECTOR_ZOOMS, false))).toBe(1)
  })

  it('previews sectors while their area is in full view, and blocks from sector zoom', () => {
    expect(fade('preview', 5, SECTOR_ZOOMS)).toBe(1)
    expect(fade('preview', 11, SECTOR_ZOOMS)).toBe(0)
    const block = blockZooms(SECTOR_ZOOMS, false)
    expect(fade('preview', 10.75, block)).toBe(0)
    expect(fade('preview', 11, block)).toBe(1)
    expect(fade('preview', 14, block)).toBe(0)
  })

  it("previews a crowded region's blocks only from 13", () => {
    const block = blockZooms(CROWDED_SECTOR_ZOOMS, true)
    expect(fade('preview', 12.75, block)).toBe(0)
    expect(fade('preview', 13, block)).toBe(1)
    expect(fade('preview', 11, CROWDED_SECTOR_ZOOMS)).toBe(1)
    expect(fade('preview', 5, CROWDED_USUAL_ZOOMS)).toBe(1)
  })

  it("keeps a sector at a region's root in full view from 0 to 14, its blocks previewing from 11", () => {
    expect(inFullView(3, ROOT_SECTOR_ZOOMS)).toBe(true)
    expect(inFullView(13.8, ROOT_SECTOR_ZOOMS)).toBe(true)
    expect(inFullView(14, ROOT_SECTOR_ZOOMS)).toBe(false)
    const block = blockZooms(ROOT_SECTOR_ZOOMS, false)
    expect(fade('preview', 10.75, block)).toBe(0)
    expect(fade('preview', 11, block)).toBe(1)
    expect(fade('preview', 12, blockZooms(ROOT_SECTOR_ZOOMS, true))).toBe(0)
  })

  it('keeps an area that is both crowded top level and usual area in full view until 13', () => {
    expect(inFullView(12.8, CROWDED_TOP_AND_USUAL_ZOOMS)).toBe(true)
    expect(inFullView(13, CROWDED_TOP_AND_USUAL_ZOOMS)).toBe(false)
  })

  it('passes taps from parent to child halfway through the swap, with no gap', () => {
    for (const [zoom, area, sector] of [
      [10.8, true, false],
      [10.875, false, true],
      [10.95, false, true],
    ] as const) {
      expect(inFullView(zoom, AREA_ZOOMS)).toBe(area)
      expect(inFullView(zoom, SECTOR_ZOOMS)).toBe(sector)
    }
  })

  it('takes taps only in full view, never from a preview', () => {
    expect(inFullView(10.5, SECTOR_ZOOMS)).toBe(false)
    expect(inFullView(12, SECTOR_ZOOMS)).toBe(true)
    expect(inFullView(13, PARKING_ZOOMS)).toBe(false)
    expect(inFullView(14, PARKING_ZOOMS)).toBe(true)
    expect(fade('preview', 14, PARKING_ZOOMS)).toBe(0)
  })
})

describe('fadeStep', () => {
  it('is the same for two zooms only where every shape is drawn the same', () => {
    const block = blockZooms(SECTOR_ZOOMS, false)
    const shapes = [AREA_ZOOMS, CROWDED_USUAL_ZOOMS, CROWDED_SECTOR_ZOOMS, SECTOR_ZOOMS, PARKING_ZOOMS, block]
    // Blocks get room for their marker at half steps.
    const all = [...shapes, { fullFrom: 15 }, { fullFrom: 14.5 }, { fullFrom: 16.5 }]
    const drawn = (zoom: number) =>
      all.map((zooms) => (['label', 'marker', 'tint'] as const).map((part) => Math.round(fade(part, zoom, zooms) * 10)))
    const lookOf = new Map<number, unknown>()
    for (let zoom = 9; zoom < 18; zoom += 0.004) {
      const step = fadeStep(zoom)
      expect(drawn(zoom)).toEqual(lookOf.get(step) ?? drawn(zoom))
      lookOf.set(step, drawn(zoom))
    }
    expect(fadeStep(11)).toBe(fadeStep(11.7))
    expect(fadeStep(13.8)).not.toBe(fadeStep(13.9))
  })
})

describe('showsName', () => {
  it('covers the last zoom level before the handover, in every tier', () => {
    for (const [zooms, from, to] of [
      [AREA_ZOOMS, 10, 11],
      [SECTOR_ZOOMS, 13, 14],
      [CROWDED_SECTOR_ZOOMS, 13, 14],
      [CROWDED_USUAL_ZOOMS, 12, 13],
      [ROOT_SECTOR_ZOOMS, 13, 14],
    ] as const) {
      expect(showsName(from - 0.01, zooms)).toBe(false)
      expect(showsName(from, zooms)).toBe(true)
      expect(showsName(to - 0.01, zooms)).toBe(true)
      expect(showsName(to, zooms)).toBe(false)
    }
  })

  it('never applies to a block or parking', () => {
    expect(showsName(15, blockZooms(SECTOR_ZOOMS, false))).toBe(false)
    expect(showsName(15, PARKING_ZOOMS)).toBe(false)
  })
})

describe('nameZoom', () => {
  it('is the zoom the map comes to rest on wherever nothing is drawn again before that', () => {
    for (let zoom = 9; zoom < 17; zoom += 0.003) {
      const rest = Math.round(zoom)
      if (fadeStep(zoom) === fadeStep(rest)) expect(nameZoom(zoom)).toBe(rest)
    }
    expect([12.99, 13, 13.5, 13.99, 14].map(nameZoom)).toEqual([13, 13, 13, 14, 14])
  })
})

describe('sectorBlockZooms', () => {
  it('reads the crowded sector zooms only for a crowded region', () => {
    expect(sectorBlockZooms(false)).toEqual(blockZooms(SECTOR_ZOOMS, false))
    expect(sectorBlockZooms(true)).toEqual(blockZooms(CROWDED_SECTOR_ZOOMS, true))
  })
})
