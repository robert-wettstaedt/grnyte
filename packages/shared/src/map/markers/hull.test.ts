import { AREA_ZOOMS, CROWDED_TOP_ZOOMS, CROWDED_USUAL_ZOOMS, SECTOR_ZOOMS } from '#map/markers/fade'
import { hullGrowth, hullOf, type LonLat } from '#map/markers/hull'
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

describe('hullOf ring', () => {
  it('draws one block as a closed circle of the pad radius', () => {
    const centre = at(0, 0)
    const ring = hullOf([centre], 40).ring
    expect(ring[0]).toEqual(ring[ring.length - 1])
    for (const p of ring) expect(metres(p, centre)).toBeCloseTo(40, 0)
  })

  it('draws two blocks as a capsule: both inside, the pad wide on either side', () => {
    const ring = hullOf([at(0, 0), at(200, 0)], 40).ring
    expect(inside(at(0, 0), ring)).toBe(true)
    expect(inside(at(200, 0), ring)).toBe(true)
    expect(inside(at(100, 38), ring)).toBe(true)
    expect(inside(at(100, 42), ring)).toBe(false)
    expect(inside(at(-42, 0), ring)).toBe(false)
  })

  it('leaves the empty corner of an L-shaped set outside, where a box would take it in', () => {
    const ring = hullOf([at(0, 0), at(0, 500), at(0, 1000), at(500, 0), at(1000, 0)], 40).ring
    expect(inside(at(900, 900), ring)).toBe(false)
    expect(inside(at(200, 200), ring)).toBe(true)
  })

  it('does not change when a block is added inside the others', () => {
    const blocks = [at(0, 0), at(300, 0), at(0, 300)]
    expect(hullOf([...blocks, at(50, 50)], 40).ring).toEqual(hullOf(blocks, 40).ring)
  })

  it('is empty without blocks', () => {
    expect(hullOf([]).ring).toEqual([])
  })
})

describe('hullOf', () => {
  it('gives each corner the direction a wider outline moves it in', () => {
    const blocks = [at(0, 0), at(300, 0), at(0, 300)]
    const { out, ring } = hullOf(blocks, 40)
    const wider = hullOf(blocks, 60).ring
    ring.forEach(([long, lat], i) => {
      const moved: LonLat = [long + (20 * out[i][0]) / M_PER_DEG_LON, lat + (20 * out[i][1]) / M_PER_DEG_LAT]
      expect(metres(moved, wider[i])).toBeLessThan(0.5)
    })
  })
})

describe('hullGrowth', () => {
  const BLOCK_RADIUS = 13.5
  const SECTOR_RADIUS = 17.5
  const sector = (zoom: number, pad: number) => pad + hullGrowth('sector', zoom, SECTOR_ZOOMS, pad)
  const area = (zoom: number, pad: number) => pad + hullGrowth('area', zoom, AREA_ZOOMS, pad)

  it("keeps a crowded region's top area clear of the area outlines in it", () => {
    for (const [zoom, pad] of [
      [11, 1],
      [12, 2],
      [13, 3],
      [14, 6],
      [15, 13],
    ]) {
      const top = hullGrowth('area', zoom, CROWDED_TOP_ZOOMS, pad)
      expect(top).toBeGreaterThanOrEqual(hullGrowth('area', zoom, CROWDED_USUAL_ZOOMS, pad) + 5)
    }
  })

  it('keeps a sector outline clear of its block markers', () => {
    expect(sector(14, 6)).toBeGreaterThanOrEqual(BLOCK_RADIUS + 5)
    expect(sector(15, 13)).toBeGreaterThanOrEqual(BLOCK_RADIUS + 5)
  })

  it('leaves a sector outline alone where its padding in metres is wide enough', () => {
    expect(sector(17, 52)).toBe(52)
  })

  it('keeps an area outline clear of its sector markers and their outlines', () => {
    expect(area(12, 2)).toBeGreaterThanOrEqual(SECTOR_RADIUS + 5)
    for (const [zoom, pad] of [
      [12, 2],
      [14, 6],
      [17, 52],
    ]) {
      expect(area(zoom, pad)).toBeGreaterThanOrEqual(sector(zoom, pad) + 5)
    }
  })

  it('leaves a faint preview at its padding in metres', () => {
    expect(sector(10, 1)).toBe(1)
  })
})
