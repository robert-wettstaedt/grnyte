import type { LonLat } from '@grnyte/shared/map/markers/hull'
import { describe, expect, it } from 'vitest'
import { keptOutline } from './outlines'

const SPOTS: LonLat[] = [
  [10, 50],
  [10.01, 50],
  [10, 50.01],
]
const copy = (spots: LonLat[]) => spots.map(([long, lat]): LonLat => [long, lat])
/** An area no other test asks for. */
let id = 0
const nextId = () => ++id

describe('keptOutline', () => {
  it('is the same object while the blocks stay where they are', () => {
    const area = nextId()
    expect(keptOutline(area, copy(SPOTS), null)).toBe(keptOutline(area, copy(SPOTS), null))
  })

  it('is another once a block moved, came or went', () => {
    const area = nextId()
    const { hull } = keptOutline(area, SPOTS, null)
    const others: LonLat[][] = [[...SPOTS.slice(0, 2), [10, 50.02]], [...SPOTS, [10.02, 50.02]], SPOTS.slice(0, 2)]
    for (const spots of others) expect(keptOutline(area, spots, null).hull).not.toEqual(hull)
  })

  it('is another for another area, another type, and an area that starts to hold others', () => {
    const area = nextId()
    const { hull } = keptOutline(area, SPOTS, null)
    expect(keptOutline(nextId(), [[20, 50]], null).hull).not.toEqual(hull)
    expect(keptOutline(area, SPOTS, 'sector').kind).toBe('sector')
    expect(keptOutline(area, SPOTS, null, true).hull).not.toEqual(hull)
  })

  it('keeps both of two sets that take turns, as a filter and its reset do', () => {
    const area = nextId()
    const [all, few] = [keptOutline(area, SPOTS, null), keptOutline(area, SPOTS.slice(0, 2), null)]
    expect(keptOutline(area, copy(SPOTS), null)).toBe(all)
    expect(keptOutline(area, copy(SPOTS.slice(0, 2)), null)).toBe(few)
  })

  it('lets go of the one not asked for the longest', () => {
    const area = nextId()
    const first = keptOutline(area, SPOTS, null)
    for (const east of [11, 12, 13]) keptOutline(area, [[east, 50]], null)
    expect(keptOutline(area, SPOTS, null)).not.toBe(first)
  })
})
