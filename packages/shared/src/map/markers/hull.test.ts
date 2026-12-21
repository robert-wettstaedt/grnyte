import { paddedHull, type LonLat } from '#map/markers/hull'
import { describe, expect, it } from 'vitest'

const LAT = 47
const M_PER_DEG_LAT = 111_320
const M_PER_DEG_LON = M_PER_DEG_LAT * Math.cos((LAT * Math.PI) / 180)

/** A point `east` and `north` metres from a fixed origin. */
const at = (east: number, north: number): LonLat => [11 + east / M_PER_DEG_LON, LAT + north / M_PER_DEG_LAT]
const metres = (a: LonLat, b: LonLat) => Math.hypot((a[0] - b[0]) * M_PER_DEG_LON, (a[1] - b[1]) * M_PER_DEG_LAT)

const inside = (point: LonLat, ring: LonLat[]) => {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if (yi > point[1] !== yj > point[1] && point[0] < ((xj - xi) * (point[1] - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

describe('paddedHull', () => {
  it('draws one block as a closed circle of the pad radius', () => {
    const centre = at(0, 0)
    const ring = paddedHull([centre], 40)
    expect(ring[0]).toEqual(ring[ring.length - 1])
    for (const p of ring) expect(metres(p, centre)).toBeCloseTo(40, 0)
  })

  it('draws two blocks as a capsule: both inside, the pad wide on either side', () => {
    const ring = paddedHull([at(0, 0), at(200, 0)], 40)
    expect(inside(at(0, 0), ring)).toBe(true)
    expect(inside(at(200, 0), ring)).toBe(true)
    expect(inside(at(100, 38), ring)).toBe(true)
    expect(inside(at(100, 42), ring)).toBe(false)
    expect(inside(at(-42, 0), ring)).toBe(false)
  })

  it('leaves the empty corner of an L-shaped set outside, where a box would take it in', () => {
    const ring = paddedHull([at(0, 0), at(0, 500), at(0, 1000), at(500, 0), at(1000, 0)], 40)
    expect(inside(at(900, 900), ring)).toBe(false)
    expect(inside(at(200, 200), ring)).toBe(true)
  })

  it('does not change when a block is added inside the others', () => {
    const blocks = [at(0, 0), at(300, 0), at(0, 300)]
    expect(paddedHull([...blocks, at(50, 50)], 40)).toEqual(paddedHull(blocks, 40))
  })

  it('is empty without blocks', () => {
    expect(paddedHull([])).toEqual([])
  })
})
