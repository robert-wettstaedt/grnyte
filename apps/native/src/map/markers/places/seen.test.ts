import type { LonLatBounds } from '@grnyte/shared/map/layers/stored'
import { describe, expect, it } from 'vitest'
import { isSeen } from './seen'

const BOX: LonLatBounds = [10, 50, 11, 51]

describe('isSeen', () => {
  it('asks where a place without an outline stands', () => {
    expect(isSeen({ at: [10.5, 50.5] }, BOX)).toBe(true)
    expect(isSeen({ at: [9.9, 50.5] }, BOX)).toBe(false)
    expect(isSeen({ at: [11.1, 50.5] }, BOX)).toBe(false)
    expect(isSeen({ at: [10.5, 49.9] }, BOX)).toBe(false)
    expect(isSeen({ at: [10.5, 51.1] }, BOX)).toBe(false)
  })

  it('sees an area whose outline reaches into view although its marker stands outside', () => {
    const outline = (east: number): { at: [number, number]; hull: [number, number][] } => ({
      at: [9, 50.5],
      hull: [
        [8, 50],
        [east, 50.5],
        [8, 51],
        [8, 50],
      ],
    })
    expect(isSeen(outline(10.1), BOX)).toBe(true)
    expect(isSeen(outline(9.9), BOX)).toBe(false)
  })

  it('sees an area larger than the view', () => {
    const hull: [number, number][] = [
      [0, 40],
      [20, 40],
      [20, 60],
      [0, 60],
      [0, 40],
    ]
    expect(isSeen({ at: [1, 41], hull }, BOX)).toBe(true)
  })

  it('sees everything while nobody knows where the map looks', () => {
    expect(isSeen({ at: [0, 0] }, undefined)).toBe(true)
  })

  it('sees a place across the 180th meridian, where the view counts on', () => {
    expect(isSeen({ at: [-179.95, 0] }, [179.8, -1, 180.1, 1])).toBe(true)
    expect(isSeen({ at: [179.95, 0] }, [-180.1, -1, -179.8, 1])).toBe(true)
    expect(isSeen({ at: [-179.5, 0] }, [179.8, -1, 180.1, 1])).toBe(false)
  })
})
