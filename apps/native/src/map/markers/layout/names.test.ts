import { resolutionAt } from '@grnyte/shared/geo/mercator'
import { SECTOR_ZOOMS } from '@grnyte/shared/map/markers/fade'
import { hullOf, hullPad, type LonLat } from '@grnyte/shared/map/markers/hull'
import { MARKER_OUTLINE_WIDTH, MARKER_SIZE } from '@grnyte/shared/map/markers/look'
import { boxOf, type Side } from '@grnyte/shared/map/markers/names'
import { describe, expect, it } from 'vitest'
import type { Place } from '../places/places'
import { hangOf, keepsName, makeRoom, nameStart, openLook, pointAt, sureNames } from './names'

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

describe('makeRoom', () => {
  // In points at 13, the zoom these names always show.
  const near = (id: number, x: number, y: number, more: Partial<Place> = {}) =>
    sector(id, [10 + x / 5825, 50 - y / 9063], { hull: undefined, ...more })
  const open = near(1, 0, 0)

  it('moves only a name in the way of the open one', () => {
    const [inTheWay, above, apart] = [near(2, 0, 62), near(3, 300, 0), near(4, -300, 0)]
    const places = [open, inTheWay, above, apart]
    const names = new Map([
      ['area-1', { side: 'right' as const, start: 22, zoom: 13 }],
      ['area-2', { side: 'above' as const, start: 22, zoom: 13 }],
      ['area-3', { side: 'above' as const, start: 22, zoom: 13 }],
      ['area-4', { side: 'below' as const, start: 22, zoom: 13 }],
    ])
    const moved = makeRoom(names, places, open, look)
    expect([...moved.keys()]).toEqual(['area-2'])
    expect(moved.get('area-2')).toMatchObject({ side: 'below', zoom: 13 })
  })

  it('keeps off a neighbour held on the right', () => {
    const [inTheWay, neighbour] = [near(2, 0, 62), near(3, -60, 92)]
    const names = new Map([
      ['area-2', { side: 'above' as const, start: 22, zoom: 13 }],
      ['area-3', { side: 'right' as const, start: 22, zoom: 13 }],
    ])
    // Below lies the neighbour's name.
    expect(makeRoom(names, [open, inTheWay, neighbour], open, look).get('area-2')!.side).toBe('right')
  })

  it('hangs a name it moves from the outline on its new side', () => {
    const at: LonLat = [10, 50 - 75 / 9063]
    const wide = near(2, 0, 75, { hull: hullOf([at], 370) })
    const placed = sureNames([wide], look).get('area-2')!
    expect(placed.hang).toEqual(hangOf(wide, 13, placed.side, placed.start, look))
    expect(placed.hang!.at[1]).toBeLessThan(at[1])

    const names = new Map([['area-2', { ...placed, side: 'above' as const }]])
    const moved = makeRoom(names, [open, wide], open, look).get('area-2')!
    expect(moved.side).toBe('below')
    expect(moved.hang).toEqual(placed.hang)
  })

  it('has nothing to do for an open block, named at zooms where no name always shows', () => {
    const block: Place = { ...near(9, 0, 0), key: 'block-9', kind: 'block', zooms: { fullFrom: 14 } }
    const names = new Map([['area-2', { side: 'above' as const, start: 22, zoom: 13 }]])
    expect(makeRoom(names, [block, near(2, 0, 62)], block, look).size).toBe(0)
  })
})

describe('hangOf', () => {
  const SIDES: Side[] = ['above', 'below', 'left', 'right']
  const metresAt = (points: number, zoom: number) => points * resolutionAt(zoom) * Math.cos((50 * Math.PI) / 180)
  const round = (metres: number) => sector(1, [10, 50], { hull: hullOf([[10, 50]], metres) })
  /** Its furthest corner off to one side, whichever side a name is on. */
  const lopsided = (points: number) => {
    const off = (metresAt(points, 13) / 111_320) as number
    const corners: LonLat[] = [
      [10, 50],
      [10 + off, 50 + 0.7 * off],
      [10 - off, 50 - 0.7 * off],
    ]
    return sector(1, [10, 50], { hull: hullOf(corners, metresAt(8, 13)) })
  }

  const crossed = (hull: LonLat[], [left, top, right, bottom]: number[], zoom: number) => {
    const line = hull.map((corner) => pointAt(corner, zoom))
    return line.slice(1).some(([bx, by], i) => {
      const [ax, ay] = line[i]
      // Walks the edge in small steps: slow, and nothing like the rule it checks.
      return Array.from({ length: 200 }, (_, n) => n / 199).some((part) => {
        const [x, y] = [ax + (bx - ax) * part, ay + (by - ay) * part]
        return x > left && x < right && y > top && y < bottom
      })
    })
  }

  it('leaves a name on its marker without an outline, under a covering one, and with it far from the name', () => {
    for (const side of SIDES) {
      const start = nameStart(round(1), 13, side, look)
      expect(hangOf(sector(1, [10, 50], { hull: undefined }), 13, side, start, look)).toBeUndefined()
      expect(hangOf(round(metresAt(5, 13)), 13, side, start, look)).toBeUndefined()
      expect(hangOf(round(metresAt(150, 13)), 13, side, start, look)).toBeUndefined()
    }
  })

  it.each([
    ['a circle through the name', round(metresAt(30, 13))],
    ['a circle that grows into the name', round(metresAt(15, 13))],
    ['an outline with its furthest corner off to one side', lopsided(30)],
  ])('keeps %s out of it up to the next whole zoom', (_, place) => {
    let hung = 0
    for (const side of SIDES) {
      for (const width of [60, 8]) {
        const sized = { ...look, widthOf: () => width }
        const start = nameStart(place, 13, side, sized)
        const hang = hangOf(place, 13, side, start, sized)
        if (hang == null) continue
        hung++
        expect(hang.start).toBeGreaterThan(0)
        const [x, y] = pointAt(place.at, 13)
        const [hx, hy] = pointAt(hang.at, 13)
        expect(Math.hypot(hx - x, hy - y) + hang.start).toBeCloseTo(start, 3)
        for (let tenth = 0; tenth < 10; tenth++) {
          const zoom = 13 + tenth / 10
          const [px, py] = pointAt(hang.at, zoom)
          const box = boxOf({ startOf: () => hang.start, width, x: px, y: py }, side)
          expect(crossed(place.hull!, box, zoom), `${side} ${width} ${zoom}`).toBe(false)
        }
      }
    }
    expect(hung).toBeGreaterThan(3)
  })
})

describe('keepsName', () => {
  const block: Place = {
    ...sector(1, [10, 50]),
    hull: undefined,
    key: 'block-1',
    kind: 'block',
    zooms: { fullFrom: 14 },
  }

  it('holds for a place without an outline, once its plain name is in full view', () => {
    expect(keepsName(block, 16)).toBe(true)
    expect(keepsName(block, 14)).toBe(false)
    expect(keepsName({ ...block, room: 15.5 }, 15.7)).toBe(true)
    expect(keepsName({ ...block, room: 15.5 }, 15)).toBe(false)
    expect(keepsName(sector(1, [10, 50]), 13.2)).toBe(false)
  })
})

describe('openLook', () => {
  it('starts the name of a place without an outline where its plain name starts', () => {
    const block: Place = {
      ...sector(1, [10, 50]),
      hull: undefined,
      key: 'block-1',
      kind: 'block',
      zooms: { fullFrom: 14 },
    }
    expect(nameStart(block, 16, 'below', openLook(block, look))).toBe(nameStart(block, 16, 'below', look))
    expect(openLook(sector(1, [10, 50]), look).gap).toBe(GAP)
  })
})
