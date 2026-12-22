import {
  CROWDED_SECTOR_ZOOMS,
  CROWDED_TOP_AND_USUAL_ZOOMS,
  CROWDED_TOP_ZOOMS,
  CROWDED_USUAL_ZOOMS,
} from '#map/markers/fade'
import { areaShapes, crowdedTops, type TreeArea } from '#map/markers/shapes'
import { CROWDED_TIER } from '#map/tiers'
import { describe, expect, it } from 'vitest'

const area = (id: number, parentFk: null | number = null, type = 'area'): TreeArea => ({ id, parentFk, type })
const byId = (areas: TreeArea[]) => new Map(areas.map((one) => [one.id, one]))

/** One root over two halves, each over many areas with one sector and block each. */
const usual = Array.from({ length: CROWDED_TIER + 2 }, (_, i) => area(100 + i, 2 + (i % 2)))
const tree = [area(1), area(2, 1), area(3, 1), ...usual]
const blocks = usual.map((parent, i) => {
  const sector = area(1000 + i, parent.id, 'sector')
  tree.push(sector)
  return { areas: [parent, sector], id: i }
})

describe('crowdedTops', () => {
  it('leaves a region alone that shows no more areas than fit', () => {
    expect(crowdedTops(blocks.slice(0, CROWDED_TIER), byId(tree)).size).toBe(0)
  })

  it('picks the first level that holds more than one area', () => {
    const tops = crowdedTops(blocks, byId(tree))
    expect(tops.size).toBe(blocks.length)
    expect([tops.get(0)?.id, tops.get(1)?.id]).toEqual([2, 3])
  })

  it('leaves a crowded region alone that has no level with fewer areas', () => {
    const flat = usual.map(({ id }) => area(id))
    const flatBlocks = flat.map((parent, id) => ({ areas: [parent], id }))
    expect(crowdedTops(flatBlocks, byId(flat)).size).toBe(0)
  })
})

describe('areaShapes', () => {
  it('shows a crowded region level by level', () => {
    const zooms = new Map(areaShapes(blocks, crowdedTops(blocks, byId(tree))).map((shape) => [shape.area.id, shape]))
    expect(zooms.get(2)).toMatchObject({ blocks: { length: blocks.length / 2 }, zooms: CROWDED_TOP_ZOOMS })
    expect(zooms.get(100)?.zooms).toBe(CROWDED_USUAL_ZOOMS)
    expect(zooms.get(1000)?.zooms).toBe(CROWDED_SECTOR_ZOOMS)
  })

  it('keeps an area that is the top level of some blocks and the usual area of others until the later handover', () => {
    const [top] = usual
    const both = [
      { areas: [usual[1]], id: 2 },
      { areas: [top], id: 1 },
    ]
    const shapes = areaShapes(
      both,
      new Map([
        [1, top],
        [2, top],
      ]),
    )
    expect(shapes.find((shape) => shape.area === top)?.zooms).toEqual({
      ...CROWDED_TOP_AND_USUAL_ZOOMS,
      holdsAreas: true,
    })
  })
})
