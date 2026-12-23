import { CROWDED_SECTOR_ZOOMS, CROWDED_TOP_ZOOMS, SECTOR_ZOOMS } from '@grnyte/shared/map/markers/fade'
import { holds } from '@grnyte/shared/map/markers/hull'
import { CROWDED_TIER } from '@grnyte/shared/map/tiers'
import { describe, expect, it } from 'vitest'
import { locate, narrow, placesOf, type AreaRow, type BlockRow, type Narrowing } from './places'

const draw = (blocks: BlockRow[], areas: AreaRow[], narrowing?: Narrowing) => {
  const located = locate(blocks, areas, 'Block')
  const kept = narrowing == null ? located : narrow(located, areas, narrowing)
  return placesOf(kept, areas, 'Parking', narrowing?.counts)
}

const area = (nid: number, type: string, parent_fk: null | number = null, parking: object[] = []): AreaRow => ({
  name: `${type} ${nid}`,
  nid,
  parent_fk,
  parking: JSON.stringify(parking),
  type,
})

const AREAS = [area(1, 'area'), area(2, 'sector', 1)]

const block = (nid: number, at: [number, number] | null, more: Partial<BlockRow> = {}): BlockRow => ({
  area: JSON.stringify({ id: 2, name: 'sector 2', parent: { id: 1, name: 'area 1', type: 'area' }, type: 'sector' }),
  area_fk: 2,
  geolocation: at == null ? null : JSON.stringify({ estimated: 0, lat: at[1], long: at[0], nid }),
  grade_counts: '{}',
  name: `block ${nid}`,
  nid,
  order: 0,
  region_fk: 1,
  ...more,
})

const byKey = (blocks: BlockRow[], areas = AREAS) => new Map(draw(blocks, areas).map((place) => [place.key, place]))

describe('placesOf', () => {
  it('draws an area as the hull of its blocks, without the empty corner of an L', () => {
    const places = byKey([block(1, [10, 50]), block(2, [10, 50.1]), block(3, [10.1, 50])])
    const hull = places.get('area-2')!.hull!
    expect(holds(hull, [10.02, 50.02])).toBe(true)
    expect(holds(hull, [10.09, 50.09])).toBe(false)
    expect(places.get('area-2')).toMatchObject({ kind: 'sector', lone: false, name: 'sector 2', zooms: SECTOR_ZOOMS })
    expect(places.get('area-1')).toMatchObject({ kind: 'area', name: 'area 1' })
  })

  it('marks an area whose blocks sit on one spot as lone', () => {
    const places = byKey([block(1, [10, 50]), block(2, [10, 50])])
    expect(places.get('area-2')!.lone).toBe(true)
    expect(places.get('area-2')!.at).toEqual([10, 50])
  })

  it('leaves a block without a location out, and its routes with it', () => {
    const places = byKey([block(1, [10, 50]), block(2, null, { grade_counts: '{"12":4}' })])
    expect(places.has('block-2')).toBe(false)
    expect(places.get('area-2')!.count).toBe(0)
  })

  it('merges grade counts, and counts a route without a grade', () => {
    const places = byKey([
      block(1, [10, 50], { grade_counts: '{"12":2,"none":1}' }),
      block(2, [10, 50.01], { grade_counts: '{"12":1,"15":3}' }),
    ])
    expect(places.get('block-1')).toMatchObject({ count: 3, text: '3' })
    expect(places.get('area-2')!.count).toBe(7)
    expect([...places.get('area-2')!.grades]).toEqual([
      [12, 3],
      [15, 3],
    ])
  })

  it('shows "?" for an estimated block and its position for a nameless one', () => {
    const estimated = JSON.stringify({ estimated: 1, lat: 50, long: 10, nid: 1 })
    const places = byKey([block(1, [10, 50], { geolocation: estimated, name: '', order: 2 })])
    expect(places.get('block-1')).toMatchObject({ estimated: true, name: 'Block 3', text: '?' })
  })

  it('gives a block without room a later room zoom than its neighbour with more routes', () => {
    const places = byKey([
      block(1, [10, 50], { grade_counts: '{"12":9}' }),
      block(2, [10.00001, 50], { grade_counts: '{"12":2}' }),
    ])
    expect(places.get('block-1')!.room).toBe(14)
    expect(places.get('block-2')!.room).toBeGreaterThan(14)
  })

  it('draws a parking spot once, with the word for parking', () => {
    const spot = { lat: 50, long: 10, nid: 7 }
    const places = draw([], [area(1, 'area', null, [spot]), area(2, 'sector', 1, [spot])])
    expect(places).toHaveLength(1)
    expect(places[0]).toMatchObject({ at: [10, 50], key: 'parking-7', kind: 'parking', name: 'Parking' })
  })

  it('gives a crowded region its own tiers', () => {
    const count = CROWDED_TIER + 1
    const tops = [area(1000, 'area'), area(1001, 'area')]
    const usual = Array.from({ length: count }, (_, i) => area(100 + i, 'area', 1000 + (i % 2)))
    const sectors = usual.map((one, i) => area(500 + i, 'sector', one.nid))
    const blocks = sectors.map((sector, i) =>
      block(i + 1, [10 + i / 100, 50], {
        area: JSON.stringify({
          id: sector.nid,
          name: sector.name,
          parent: { id: usual[i].nid, name: usual[i].name, type: 'area' },
          type: 'sector',
        }),
        area_fk: sector.nid,
      }),
    )
    const places = byKey(blocks, [...tops, ...usual, ...sectors])
    expect(places.get('area-1000')!.zooms).toEqual(CROWDED_TOP_ZOOMS)
    expect(places.get('area-500')!.zooms).toEqual(CROWDED_SECTOR_ZOOMS)
    expect(places.get('block-1')!.zooms.previewFrom).toBe(CROWDED_SECTOR_ZOOMS.fullFrom)
  })
})

describe('narrowed by a search or a filter', () => {
  const NONE: Narrowing = { open: null, routeBlocks: new Set(), search: '' }
  const spot = { lat: 50, long: 10, nid: 7 }
  const forest = { ...area(2, 'sector', 1, [spot]), description: 'Above the river' }
  const rows = [
    block(1, [10, 50], { grade_counts: '{"12":2,"15":1}', name: 'Egg' }),
    block(2, [10, 50.01], { description: 'Sloper start', grade_counts: '{"15":1}', name: 'Cube' }),
  ]
  const drawn = (more: Partial<Narrowing>, blocks = rows, areas = [area(1, 'area'), forest]) =>
    new Map(draw(blocks, areas, { ...NONE, ...more }).map((place) => [place.key, place]))
  const keys = (more: Partial<Narrowing>) => [...drawn(more).keys()].filter((key) => key.startsWith('block'))
  const counts = {
    gradeCountByBlock: new Map([[1, new Map([[12, 2]])]]),
    routeCountByBlock: new Map([[1, 2]]),
  }

  it('drops a block the filter leaves nothing of, and counts what is left', () => {
    const places = drawn({ counts })
    expect(places.has('block-2')).toBe(false)
    expect(places.get('block-1')).toMatchObject({ count: 2, text: '2' })
    expect(places.get('area-2')!.count).toBe(2)
    expect([...places.get('area-2')!.grades]).toEqual([[12, 2]])
  })

  it('finds a block by its name or description, by its area and by a route', () => {
    expect(keys({ search: 'egg' })).toEqual(['block-1'])
    expect(keys({ search: 'SLOPER' })).toEqual(['block-2'])
    expect(keys({ search: 'river' })).toEqual(['block-1', 'block-2'])
    expect(keys({ routeBlocks: new Set([2]), search: 'rubber' })).toEqual(['block-2'])
    expect(keys({ counts, routeBlocks: new Set([2]), search: 'rubber' })).toEqual([])
  })

  it('keeps the open block, with none of its routes counted', () => {
    expect(drawn({ counts, open: { id: 2, kind: 'blocks' } }).get('block-2')).toMatchObject({ count: 0, text: '0' })
  })

  it('leaves nothing but the parking where nothing matches', () => {
    expect([...drawn({ search: 'nowhere' }).keys()]).toEqual(['parking-7'])
  })

  // The map's rows name a sector and its parent only.
  it('keeps every block under an open area three levels up, and still draws the area between', () => {
    const areas = [area(9, 'area'), area(1, 'area', 9), forest]
    expect([...drawn({ open: { id: 9, kind: 'areas' }, search: 'nowhere' }, rows, areas).keys()]).toEqual([
      'area-1',
      'area-2',
      'block-1',
      'block-2',
      'parking-7',
    ])
  })

  it('hands back the blocks it had where the same are left, so a tap lays nothing out again', () => {
    const areas = [area(1, 'area'), forest]
    const blocks = locate(rows, areas, 'Block')
    const search = { ...NONE, search: 'egg' }
    const found = narrow(blocks, areas, search)
    const opened = (open: Narrowing['open']) => narrow(blocks, areas, { ...search, open }, found)
    expect(opened({ id: 1, kind: 'blocks' })).toBe(found)
    expect(opened({ id: 77, kind: 'areas' })).toBe(found)
    expect(opened({ id: 2, kind: 'blocks' }).map(({ id }) => id)).toEqual([1, 2])
    expect(narrow(blocks, areas, NONE)).toBe(blocks)
  })
})
