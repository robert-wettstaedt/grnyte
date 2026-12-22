import { SECTOR_ZOOMS } from '@grnyte/shared/map/markers/fade'
import { hullOf, hullPad } from '@grnyte/shared/map/markers/hull'
import { MARKER_OUTLINE_WIDTH, MARKER_SIZE } from '@grnyte/shared/map/markers/look'
import { describe, expect, it } from 'vitest'
import type { Place } from '../places/places'
import { nameStart, sureNames } from './names'

const GAP = 5
const look = { gap: GAP, widthOf: () => 60 }

const sector = (id: number, at: [number, number], more: Partial<Place> = {}): Place => ({
  at,
  count: 5,
  grades: new Map(),
  hull: hullOf([at, [at[0] + 0.004, at[1]]], hullPad('sector')),
  id,
  key: `area-${id}`,
  kind: 'sector',
  name: `Sector ${id}`,
  zooms: SECTOR_ZOOMS,
  ...more,
})

describe('nameStart', () => {
  const beside = MARKER_SIZE.sector / 2 + MARKER_OUTLINE_WIDTH + GAP

  it('starts beside the marker where no outline runs through the name', () => {
    expect(nameStart(sector(1, [10, 50], { hull: undefined }), 13, 'below', look)).toBe(beside)
    // Far out the outline is smaller than the marker over it.
    expect(nameStart(sector(1, [10, 50]), 11, 'below', look)).toBe(beside)
  })

  it('starts past the outline that would run through the name', () => {
    // A circle of 400 m: at 13 its lower edge lies about 33 points under the centre, where the name would start.
    const round = sector(1, [10, 50], { hull: hullOf([[10, 50]], 400) })
    const start = nameStart(round, 13, 'below', look)
    expect(start).toBeGreaterThan(33)
    expect(start).toBeLessThan(33 + GAP + 2)
    expect(nameStart(round, 12, 'below', look)).toBeLessThan(start)
  })

  it('puts a name whose marker has handed over in the middle', () => {
    expect(nameStart(sector(1, [10, 50]), 15, 'below', look)).toBe(0)
  })

  it('keeps the name of the open place below its whole outline, the marker shown or handed over', () => {
    // A wide outline: an unselected name would fit under the marker, between the corners.
    const wide = sector(1, [10, 50], { hull: hullOf([[10, 50]], 400), key: 'open' })
    const open = { ...look, selected: 'open' }
    for (const zoom of [13, 14, 15]) {
      const foot = 400 / (40075016.686 / 256 / 2 ** zoom) / Math.cos((50 * Math.PI) / 180)
      expect(nameStart(wide, zoom, 'below', open)).toBeGreaterThan(foot)
      expect(nameStart(wide, zoom, 'below', open)).toBeLessThan(foot + 8)
    }
    // Under an outline smaller than the marker, the name still clears the marker.
    expect(nameStart(wide, 9, 'below', open)).toBeGreaterThan(beside)
  })
})

describe('sureNames', () => {
  it('gives two sectors on one spot different sides, the one with more routes choosing first', () => {
    const names = sureNames([sector(1, [10, 50]), sector(2, [10, 50], { count: 9 })], look)
    expect(names.get('area-2')!.side).toBe('below')
    expect(names.get('area-1')!.side).not.toBe('below')
  })

  it('places names for the last zoom level before the handover only', () => {
    const far = sector(3, [11, 50], { zooms: { fullFrom: 0, handover: 11 } })
    const names = sureNames([sector(1, [10, 50]), far], look)
    expect(names.get('area-1')!.zoom).toBe(13)
    expect(names.get('area-3')!.zoom).toBe(10)
  })

  it('has no name for a block or a parking spot', () => {
    const block: Place = {
      ...sector(4, [10, 50]),
      hull: undefined,
      key: 'block-4',
      kind: 'block',
      zooms: { fullFrom: 14 },
    }
    expect(sureNames([block], look).size).toBe(0)
  })
})
