import { CROWDED_SECTOR_ZOOMS, CROWDED_TOP_ZOOMS, SECTOR_ZOOMS } from '@grnyte/shared/map/markers/fade'
import { holds } from '@grnyte/shared/map/markers/hull'
import { CROWDED_TIER } from '@grnyte/shared/map/tiers'
import { describe, expect, it } from 'vitest'
import { placesOf, type AreaRow, type BlockRow } from './places'

const COPY = { block: 'Block', parking: 'Parking' }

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

const byKey = (blocks: BlockRow[], areas = AREAS) =>
  new Map(placesOf(blocks, areas, COPY).map((place) => [place.key, place]))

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
    const places = placesOf([], [area(1, 'area', null, [spot]), area(2, 'sector', 1, [spot])], COPY)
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
