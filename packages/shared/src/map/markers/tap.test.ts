import { AREA_ZOOMS, blockZooms, ROOT_SECTOR_ZOOMS, SECTOR_ZOOMS } from '#map/markers/fade'
import { winner, type Hits, type TapTarget } from '#map/markers/tap'
import { describe, expect, it } from 'vitest'

const area: TapTarget = { key: 'area', kind: 'area', zooms: AREA_ZOOMS }
const sector: TapTarget = { key: 'sector', kind: 'sector', zooms: SECTOR_ZOOMS }
const block = (key: string, room?: number): TapTarget => ({
  key,
  kind: 'block',
  room,
  zooms: blockZooms(SECTOR_ZOOMS, false),
})
const near = (marker: TapTarget, distance: number) => ({ distance, marker })
const tap = (zoom: number, hits: Partial<Hits<TapTarget>>, selected?: string) =>
  winner({ hulls: [], markers: [], names: [], ...hits }, zoom, selected)?.key

describe('winner', () => {
  it("opens nothing for a tap inside an area's or sector's outline at block zoom", () => {
    expect(tap(14, { hulls: [area, sector] })).toBeUndefined()
  })

  it('opens the sector, not the area around it, for a tap inside its shape at sector zoom', () => {
    expect(tap(12, { hulls: [area, sector] })).toBe('sector')
    expect(tap(10, { hulls: [area, sector] })).toBe('area')
  })

  it('opens the sector where it and a neighbouring area overlap, because its outline is drawn on top', () => {
    const rootSector: TapTarget = { ...sector, zooms: ROOT_SECTOR_ZOOMS }
    expect(tap(10, { hulls: [area, rootSector] })).toBe('sector')
    expect(tap(10, { hulls: [rootSector, area] })).toBe('sector')
    expect(tap(10, { hulls: [area, rootSector] }, 'area')).toBe('area')
  })

  it('takes a tap on the selected sector where the map zoomed out to fit it, and none on its neighbours', () => {
    const other: TapTarget = { ...sector, key: 'other' }
    expect(tap(10, { hulls: [area], markers: [near(sector, 0)] }, 'sector')).toBe('sector')
    expect(tap(10, { hulls: [area], markers: [near(other, 0)] }, 'sector')).toBe('area')
  })

  it('opens the sector for a tap on one of its faint block dots', () => {
    expect(tap(12, { hulls: [area, sector], markers: [near(block('b'), 0)] })).toBe('sector')
  })

  it('opens a block tapped 15 points from its centre, and none beyond 22', () => {
    expect(tap(14, { markers: [near(block('b'), 15)] })).toBe('b')
    expect(tap(14, { markers: [near(block('b'), 23)] })).toBeUndefined()
  })

  it('opens the marker drawn on top where two lie under the finger', () => {
    expect(tap(14, { markers: [near(block('selected'), 10), near(block('b'), 5)] }, 'selected')).toBe('selected')
    expect(tap(14, { markers: [near(block('below'), 3), near(block('above'), 9)] })).toBe('above')
  })

  it('opens what a name names, also once its marker has handed over', () => {
    expect(tap(15, { hulls: [sector], names: [sector] })).toBe('sector')
  })

  it('takes a marker under the finger before a name, and a name before a marker that is only near', () => {
    expect(tap(15, { markers: [near(block('b'), 5)], names: [sector] })).toBe('b')
    expect(tap(15, { markers: [near(block('b'), 18)], names: [sector] })).toBe('sector')
  })

  it('opens the closest of dots and markers where a dot is in reach', () => {
    const dot = block('dot', 17)
    expect(tap(15, { markers: [near(dot, 12), near(block('other', 17), 6)] })).toBe('other')
    expect(tap(15, { markers: [near(dot, 8), near(block('full'), 18)] })).toBe('dot')
    expect(tap(15, { markers: [near(dot, 8), near(block('full'), 10)] })).toBe('full')
  })
})
