import type { BlockDetail } from '$lib/entities/guidebook/block/model/dto'
import { inFullView } from '@grnyte/shared/map/markers/fade'
import { MAX_ROOM_ZOOM } from '@grnyte/shared/map/markers/room'
import { Polygon } from 'ol/geom'
import { flushSync } from 'svelte'
import { describe, expect, it } from 'vitest'
import { createMapData } from './data.svelte'
import type { BlocksMapProps } from './types'

/**
 * The map draws outer areas when zoomed out, sectors in the middle, block markers up close. A block
 * inside no shape is invisible at that zoom, which is what this is here to catch.
 */
const block = (id: number, areas: { id: number; name: string; type: 'area' | 'sector' }[]): BlockDetail =>
  ({
    areas: areas.map((area) => ({ ...area, areas: [] })),
    geolocation: { estimated: false, lat: 49.3, long: 12.1 },
    id,
    name: `Block ${id}`,
    order: 0,
    rawName: `Block ${id}`,
    regionFk: 1,
    topoImages: [],
  }) as unknown as BlockDetail

const AREA = { id: 10, name: 'Forest', type: 'area' } as const
const SECTOR = { id: 20, name: 'Wall', type: 'sector' } as const
const ROOT_SECTOR = { id: 30, name: 'Root 2', type: 'sector' } as const

/** The areas and sectors in full view at `zoom`, by id. */
const shownAt = (data: ReturnType<typeof createMapData>, zoom: number) =>
  data.shapes.filter((shape) => inFullView(zoom, shape.zooms)).map(({ area }) => area.id)

const at = (b: BlockDetail, lat: number, long: number, estimated = false) =>
  ({ ...b, geolocation: { ...b.geolocation, estimated, lat, long } }) as BlockDetail

describe('createMapData shapes by zoom', () => {
  it('shows the outermost area from afar, its sector from 11, and neither once the blocks show', () => {
    const data = createMapData({ blocks: [block(1, [AREA, SECTOR])] })
    expect([5, 10, 11, 13, 14].map((zoom) => shownAt(data, zoom))).toEqual([
      [AREA.id],
      [AREA.id],
      [SECTOR.id],
      [SECTOR.id],
      [],
    ])
  })

  it('keeps a root sector in one shape until its blocks show, so they do not vanish when zoomed out', () => {
    const data = createMapData({ blocks: [block(2, [ROOT_SECTOR])] })
    expect(data.shapes).toHaveLength(1)
    expect([0, 11, 13].map((zoom) => shownAt(data, zoom))).toEqual([[30], [30], [30]])
    expect(shownAt(data, 14)).toEqual([])
  })

  it('leaves a block with no area chain in no shape', () => {
    expect(createMapData({ blocks: [block(3, [])] }).shapes).toEqual([])
  })
})

describe('createMapData lone shapes', () => {
  const lone = (...blocks: BlockDetail[]) => createMapData({ blocks }).shapes.map((shape) => shape.lone)

  it('marks a shape whose blocks all sit on one spot, however many they are', () => {
    expect(lone(block(1, [ROOT_SECTOR]))).toEqual([true])
    expect(lone(block(1, [ROOT_SECTOR]), block(2, [ROOT_SECTOR]))).toEqual([true])
    expect(lone(block(1, [ROOT_SECTOR]), at(block(2, [ROOT_SECTOR]), 49.31, 12.1))).toEqual([false])
  })
})

describe('createMapData shape contents', () => {
  const OTHER_SECTOR = { id: 21, name: 'Slab', type: 'sector' } as const
  const data = createMapData({
    blocks: [
      at(block(1, [AREA, SECTOR]), 49.3, 12.1),
      at(block(2, [AREA, SECTOR]), 49.31, 12.12),
      at(block(3, [AREA, OTHER_SECTOR]), 49.35, 12.2),
      at(block(4, [ROOT_SECTOR]), 50, 13),
      { ...block(5, [AREA, SECTOR]), geolocation: null } as unknown as BlockDetail,
    ],
    gradeCountByBlock: new Map([
      [1, new Map([[5, 2]])],
      [
        2,
        new Map([
          [5, 1],
          [7, 4],
        ]),
      ],
      [4, new Map([[3, 1]])],
      [5, new Map([[9, 9]])],
    ]),
    routeCountByBlock: new Map([
      [1, 2],
      [2, 5],
      [3, 1],
      [5, 9],
    ]),
  })

  it('sums the routes and merges the grades of the located blocks of each', () => {
    const contents = data.shapes.map(({ area, gradeCounts, kind, routeCount }) => ({
      grades: Object.fromEntries(gradeCounts),
      kind,
      name: area.name,
      routeCount,
    }))
    expect(contents).toHaveLength(4)
    expect(contents).toEqual(
      expect.arrayContaining([
        { grades: { 5: 3, 7: 4 }, kind: 'area', name: 'Forest', routeCount: 8 },
        { grades: { 5: 3, 7: 4 }, kind: 'sector', name: 'Wall', routeCount: 7 },
        { grades: {}, kind: 'sector', name: 'Slab', routeCount: 1 },
        { grades: { 3: 1 }, kind: 'sector', name: 'Root 2', routeCount: 0 },
      ]),
    )
  })

  it('draws an outline around the blocks that leaves the empty corner of an L outside', () => {
    const [shape] = createMapData({
      blocks: [
        at(block(1, [SECTOR]), 49.3, 12.1),
        at(block(2, [SECTOR]), 49.3, 12.12),
        at(block(3, [SECTOR]), 49.32, 12.1),
      ],
    }).shapes
    const outline = new Polygon([shape.hull])
    for (const corner of [
      [12.1, 49.3],
      [12.12, 49.3],
      [12.1, 49.32],
    ])
      expect(outline.intersectsCoordinate(corner)).toBe(true)
    expect(outline.intersectsCoordinate([12.12, 49.32])).toBe(false)
  })

  it('keeps each outline outside the ones in it, also where an area holds areas', () => {
    // Over thirty areas make the region crowded, so the two at its top draw around them.
    const parents = Array.from({ length: 32 }, (_, i) => ({ id: 100 + i, name: `Area ${i}`, type: 'area' as const }))
    const sectors = parents.map((_, i) => ({ id: 200 + i, name: `Sector ${i}`, type: 'sector' as const }))
    const tree = [
      { id: 1, name: 'North' },
      { id: 2, name: 'South' },
      ...parents.map((area, i) => ({ ...area, parentFk: 1 + (i % 2) })),
      ...sectors.map((sector, i) => ({ ...sector, parentFk: 100 + i })),
    ] as unknown as BlocksMapProps['areas']
    const blocks = parents.map((area, i) => at(block(i, [area, sectors[i]]), 49.3 + i / 100, 12.1))
    const { shapes } = createMapData({ areas: tree, blocks })
    const south = (id: number) => new Polygon([shapes.find(({ area }) => area.id === id)!.hull]).getExtent()[1]
    expect(south(1)).toBeLessThan(south(100))
    expect(south(100)).toBeLessThan(south(200))
  })
})

describe('createMapData room for block markers', () => {
  const rooms = (blocks: BlockDetail[], counts: [number, number][]) =>
    createMapData({ blocks, routeCountByBlock: new Map(counts) }).blocks.map(({ block, room }) => [block.id, room])

  it('gives the block with more routes its marker from 14, and one on the same spot only at the last step', () => {
    const blocks = [block(1, [SECTOR]), block(2, [SECTOR]), at(block(3, [SECTOR]), 49.4, 12.1)]
    const counts: [number, number][] = [
      [1, 2],
      [2, 5],
      [3, 1],
    ]
    expect(rooms(blocks, counts)).toEqual([
      [1, MAX_ROOM_ZOOM],
      [2, 14],
      [3, 14],
    ])
  })

  it('does not let a block of another region take the room', () => {
    const other = { ...block(2, [ROOT_SECTOR]), regionFk: 2 }
    expect(
      rooms(
        [block(1, [SECTOR]), other],
        [
          [1, 2],
          [2, 5],
        ],
      ),
    ).toEqual([
      [1, 14],
      [2, 14],
    ])
  })

  it('lets an exact location go before an estimated one', () => {
    expect(rooms([at(block(1, [SECTOR]), 49.3, 12.1, true), block(2, [SECTOR])], [])).toEqual([
      [1, MAX_ROOM_ZOOM],
      [2, 14],
    ])
  })
})

describe('createMapData thinning a crowded region', () => {
  type Node = { id: number; parentFk?: number; type: 'area' | 'sector' }

  /** Two areas over 32 more, each with one sector of one block. */
  const crowdedRegion = () => {
    const areas: Node[] = [1, 2].map((id) => ({ id, type: 'area' }))
    const blocks: BlockDetail[] = []
    for (let id = 100; id < 132; id++) {
      areas.push({ id, parentFk: id < 116 ? 1 : 2, type: 'area' }, { id: id * 10, parentFk: id, type: 'sector' })
      blocks.push(
        block(id, [
          { id, name: `A${id}`, type: 'area' },
          { id: id * 10, name: `S${id}`, type: 'sector' },
        ]),
      )
    }
    return { areas, blocks }
  }
  /** One block per sector and one sector per area: today's far view draws those areas. */
  const region = (roots: number[], areasPerRoot: number, wrapper?: number) => {
    const nodes: Node[] = wrapper == null ? [] : [{ id: wrapper, type: 'area' }]
    const blocks: BlockDetail[] = []
    for (const root of roots) {
      nodes.push({ id: root, parentFk: wrapper, type: 'area' })
      for (let i = 0; i < areasPerRoot; i++) {
        const area = root * 100 + i
        nodes.push({ id: area, parentFk: root, type: 'area' }, { id: area * 10, parentFk: area, type: 'sector' })
        const parent = { id: area, name: `A${area}`, type: 'area' } as const
        blocks.push(block(area, [parent, { id: area * 10, name: `S${area}`, type: 'sector' }]))
      }
    }
    const areas = nodes.map((node) => ({ ...node, areas: [], name: `N${node.id}` }))
    const data = createMapData({ areas: areas as never, blocks })
    const kindsAt = (zoom: number) => {
      const shown = data.shapes.filter((shape) => inFullView(zoom, shape.zooms))
      return `${shown.length} ${[...new Set(shown.map(({ kind }) => kind))].join('+')}`
    }
    return { at11: kindsAt(11), at13: kindsAt(13), far: kindsAt(10), top: shownAt(data, 10).slice(0, 3) }
  }

  it("draws a crowded region by its top level, today's areas in the middle, its sectors late", () => {
    expect(region([1, 2], 16)).toEqual({ at11: '32 area', at13: '32 sector', far: '2 area', top: [1, 2] })
  })

  it('steps inside a lone wrapper to reach the top level', () => {
    expect(region([1, 2, 3], 11, 9)).toEqual({ at11: '33 area', at13: '33 sector', far: '3 area', top: [1, 2, 3] })
  })

  it('leaves a deeper region under the limit as it is: regions 4 and 34 draw 18 and 15 today', () => {
    expect(region([1, 2], 10)).toEqual({ at11: '20 sector', at13: '20 sector', far: '20 area', top: [100, 101, 102] })
  })

  it('leaves a region at or under the limit as it is: region 32 today is a wrapper over 14 areas', () => {
    expect(region([1], 14, 9)).toEqual({ at11: '14 sector', at13: '14 sector', far: '14 area', top: [100, 101, 102] })
  })

  it("leaves a crowded region whose top level is today's areas as it is", () => {
    expect(region([1], 31)).toEqual({ at11: '31 sector', at13: '31 sector', far: '31 area', top: [100, 101, 102] })
  })

  it('leaves a region of exactly CROWDED_TIER areas as it is', () => {
    expect(region([1, 2], 15)).toEqual({ at11: '30 sector', at13: '30 sector', far: '30 area', top: [100, 101, 102] })
  })

  it('draws one shape for a top level that also holds sectors of its own, until those take over at 13', () => {
    const { areas, blocks } = crowdedRegion()
    areas.push({ id: 20, parentFk: 1, type: 'sector' })
    blocks.push(
      block(20, [
        { id: 1, name: 'Mixed', type: 'area' },
        { id: 20, name: 'S', type: 'sector' },
      ]),
    )
    const data = createMapData({ areas: areas.map((a) => ({ ...a, areas: [], name: `N${a.id}` })) as never, blocks })
    expect(data.shapes.filter(({ area }) => area.id === 1)).toHaveLength(1)
    expect([10, 12, 13].map((zoom) => shownAt(data, zoom).includes(1))).toEqual([true, true, false])
  })

  it("previews a crowded region's blocks from 13, another region's from 11", () => {
    const sector = { id: 20, name: 'Wall', type: 'sector' } as const
    expect(createMapData({ blocks: [block(1, [AREA, sector])] }).blocks[0].zooms.previewFrom).toBe(11)
    const { areas: crowdedAreas, blocks } = crowdedRegion()
    const data = createMapData({ areas: crowdedAreas.map((a) => ({ ...a, areas: [], name: '' })) as never, blocks })
    expect(new Set(data.blocks.map(({ zooms }) => zooms.previewFrom))).toEqual(new Set([13]))
  })

  it('keeps every shape when an area sync changes nothing they draw', () => {
    const { areas, blocks } = crowdedRegion()
    const props = $state({ areas: areas.map((area) => ({ ...area, areas: [], name: `N${area.id}` })), blocks })
    let runs = 0
    const stop = $effect.root(() => {
      const data = createMapData(props as never)
      $effect(() => {
        void [data.shapes, data.blocks]
        runs++
      })
    })
    flushSync()
    props.areas = props.areas.map((area) => ({ ...area }))
    flushSync()
    expect(runs).toBe(1)
    props.areas = props.areas.map((area) => (area.id === 1 ? { ...area, name: 'Renamed' } : area))
    flushSync()
    stop()
    expect(runs).toBe(2)
  })
})
