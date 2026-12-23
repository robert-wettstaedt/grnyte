import { describe, expect, it } from 'vitest'
import { placeNames, startPast, type Name, type Side } from './names'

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
