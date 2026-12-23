import { resolutionAt } from '#geo/mercator'
import { SECTOR_ZOOMS } from '#map/markers/fade'
import { hullOf, type LonLat } from '#map/markers/hull'
import { MARKER_OUTLINE_WIDTH, MARKER_SIZE } from '#map/markers/look'
import type { TapTarget } from '#map/markers/tap'
import { describe, expect, it } from 'vitest'
import {
  FOOT_GAP,
  nameStart,
  placeNames,
  reachOver,
  ringAround,
  selectionBox,
  startPast,
  sureNames,
  type Name,
  type Ring,
  type Side,
} from './names'

const name = (key: string, x: number, y: number, more: Partial<Name> = {}): Name => ({
  key,
  startOf: () => 20,
  width: 80,
  x,
  y,
  ...more,
})
const spots = (names: Name[]) => names.map(({ x, y }) => ({ radius: 16, x, y }))
const place = (...names: Name[]) => Object.fromEntries(placeNames(names, spots(names)))

describe('placeNames', () => {
  it('puts a name below its marker where it is free', () => {
    expect(place(name('a', 0, 0), name('b', 500, 0))).toEqual({ a: 'below', b: 'below' })
  })

  it('keeps two names on one spot apart, the first in the list below', () => {
    expect(place(name('a', 0, 0), name('b', 0, 0))).toEqual({ a: 'below', b: 'above' })
  })

  it('moves a name off a marker below it', () => {
    expect(place(name('a', 0, 0), name('b', 0, 36)).a).toBe('above')
  })

  it('places every name, even where nothing is free', () => {
    const crowd = Array.from({ length: 9 }, (_, i) => name(String(i), i, i))
    expect(Object.keys(place(...crowd))).toHaveLength(9)
  })

  it('leaves the open one below, whatever its place in the list', () => {
    expect(place(name('a', 0, 0), name('b', 0, 0, { settled: 'below' }))).toEqual({ a: 'above', b: 'below' })
  })

  it('keeps off a name held on another side', () => {
    // b's name lies right of it, over the place below a.
    expect(place(name('a', 60, 0), name('b', 0, 30, { settled: 'right' }))).toEqual({ a: 'above', b: 'right' })
  })

  it('counts what a name would cover once, though it lies in several squares of the grid', () => {
    const across = { radius: 3, x: 128, y: 89 }
    const others = [
      { radius: 4, x: 100, y: 31 },
      { radius: 8, x: 190, y: 60 },
      { radius: 8, x: 60, y: 60 },
    ]
    expect(placeNames([name('a', 128, 60)], [across, ...others]).get('a')).toBe('below')
  })

  it('leaves a side where the name would start far from its marker', () => {
    const far = name('a', 0, 0, { startOf: (side) => (side === 'below' ? 120 : 20) })
    expect(place(far).a).toBe('above')
  })
})

describe('startPast', () => {
  const START = 20
  const GAP = 4
  const past = (line: [number, number][], side: Side) => startPast(line, side, { gap: GAP, start: START, width: 80 })
  const box = (left: number, top: number, right: number, bottom: number): [number, number][] => [
    [left, top],
    [right, top],
    [right, bottom],
    [left, bottom],
    [left, top],
  ]

  it('starts past a line that would run through the name, on every side', () => {
    expect(past(box(-200, -200, 200, 30), 'below')).toBe(34)
    expect(past(box(-200, -30, 200, 200), 'above')).toBe(34)
    expect(past(box(-200, -200, 60, 200), 'right')).toBe(64)
    expect(past(box(-60, -200, 200, 200), 'left')).toBe(64)
  })

  it('stays where the line runs beyond the name or under the marker', () => {
    for (const side of ['above', 'below', 'left', 'right'] as const) {
      expect(past(box(-200, -200, 200, 200), side)).toBe(START)
      expect(past(box(-5, -5, 5, 5), side)).toBe(START)
    }
  })

  it('stays between an edge that ends at the marker and one beyond the name', () => {
    const wedge: [number, number][] = [
      [-100, -100],
      [50, 12],
      [50, 200],
      [-100, 200],
      [-100, -100],
    ]
    expect(past(wedge, 'below')).toBe(START)
  })

  it('looks at the line where the name is, not at the lowest point of the shape', () => {
    // Runs down to the right: 28 under the marker, 120 at its far end.
    const slanted: [number, number][] = [
      [-100, -60],
      [300, 110],
      [300, 120],
      [0, 28],
      [-100, -2],
      [-100, -60],
    ]
    expect(past(slanted, 'below')).toBeGreaterThan(40)
    expect(past(slanted, 'below')).toBeLessThan(50)
  })
})

describe('reachOver', () => {
  const box = (left: number, top: number, right: number, bottom: number): Ring => [
    [left, top],
    [right, top],
    [right, bottom],
    [left, bottom],
    [left, top],
  ]
  const over = (line: Ring, side: Side, more = {}) => reachOver(line, side, { gap: 4, start: 20, width: 80, ...more })

  it('reaches as far as a corner off to the side, where the line leaves the name out on the straight way', () => {
    const corner: Ring = [
      [-100, -50],
      [100, -50],
      [30, 60],
      [-100, 10],
      [-100, -50],
    ]
    expect(over(corner, 'below')).toEqual({ crosses: true, far: 60 })
  })

  it('sees a line that grows into the name, also into one of a single letter beside the marker', () => {
    for (const [side, width] of [
      ['below', 80],
      ['right', 8],
      ['left', 8],
    ] as const) {
      const inside = box(-15, -15, 15, 15)
      expect(over(inside, side, { width }).crosses).toBe(false)
      expect(over(inside, side, { grow: 2, width }).crosses).toBe(true)
      expect(over(box(-60, -60, 60, 60), side, { grow: 2, width: 30 }).crosses).toBe(false)
    }
  })

  it('reads a line in other units by its scale', () => {
    const line = box(-200, -200, 200, 30)
    const half = line.map(([x, y]): [number, number] => [x / 2, y / 2])
    const options = { gap: 4, start: 20, width: 80 }
    expect(startPast(half, 'below', { ...options, scale: 2 })).toBe(startPast(line, 'below', options))
  })
})

describe('the name of an area or sector', () => {
  const GAP = 5
  const AT: LonLat = [10, 50]
  /** `metres` around a spot `south` of the marker, in degrees. */
  type Marked = TapTarget & { at: LonLat; count: number; metres?: number; south?: number }
  const sector = (id: number, more: Partial<Marked> = {}): Marked => ({
    at: AT,
    count: 5,
    key: `area-${id}`,
    kind: 'sector',
    zooms: SECTOR_ZOOMS,
    ...more,
  })
  const look = {
    gap: GAP,
    ringOf: ({ at, metres, south = 0 }: Marked) =>
      metres == null ? undefined : ringAround(at, hullOf([[at[0], at[1] - south]], metres)),
    widthOf: () => 60,
  }
  const beside = MARKER_SIZE.sector / 2 + MARKER_OUTLINE_WIDTH + GAP
  /** Pixels of `metres` on the ground, at the latitude of `AT`. */
  const pixels = (metres: number, zoom: number) => metres / resolutionAt(zoom) / Math.cos((AT[1] * Math.PI) / 180)

  it('starts beside its marker, past an outline that runs through it, and in the middle once handed over', () => {
    expect(nameStart(sector(1), 13, 'below', look)).toBe(beside)
    // Reaches 20 pixels down, but nobody sees an outline this small under its marker.
    expect(nameStart(sector(1, { metres: 245, south: 0.0022 }), 12, 'below', look)).toBe(beside)
    expect(nameStart(sector(1, { metres: 400 }), 13, 'below', look)).toBe(Math.round(pixels(400, 13)) + GAP)
    expect(nameStart(sector(1, { metres: 400 }), 14, 'below', look)).toBe(0)
  })

  it('starts below the whole outline while open, once the marker has handed over', () => {
    const start = nameStart(sector(1, { metres: 400 }), 14, 'below', { ...look, selected: 'area-1' })
    expect(start).toBeCloseTo(pixels(400, 14) + FOOT_GAP, 0)
  })

  it('always shows in the last zoom before the handover only, the one with more routes choosing first', () => {
    const block = { ...sector(3), key: 'block-3', kind: 'block' as const, zooms: { fullFrom: 13 } }
    const all = [sector(1), sector(2, { count: 9 }), block]
    expect(sureNames(all, 12, look).size).toBe(0)
    expect(sureNames(all, 14, look).size).toBe(0)
    const names = sureNames(all, 13, look)
    expect([...names.keys()].sort()).toEqual(['area-1', 'area-2'])
    expect(names.get('area-2')).toEqual({ side: 'below', start: beside })
    expect(names.get('area-1')!.side).not.toBe('below')
  })

  it('keeps the open one below, whoever has more routes', () => {
    const names = sureNames([sector(1), sector(2, { count: 9 })], 13, { ...look, selected: 'area-1' })
    expect(names.get('area-1')!.side).toBe('below')
    expect(names.get('area-2')!.side).not.toBe('below')
  })
})

describe('selectionBox', () => {
  const marker = { radius: 20, start: 25, width: 60 }

  it('holds the marker and its name', () => {
    expect(selectionBox([100, 100], marker)).toEqual([70, 80, 130, 143])
    expect(selectionBox([100, 100], { ...marker, width: 10 })).toEqual([80, 80, 120, 143])
  })

  it('grows to the outline where that reaches further', () => {
    expect(selectionBox([100, 100], { ...marker, outline: [0, 90, 110, 200] })).toEqual([0, 80, 130, 200])
  })
})
