import { AREA_ZOOMS, SECTOR_ZOOMS } from '@grnyte/shared/map/markers/fade'
import { hullOf } from '@grnyte/shared/map/markers/hull'
import { describe, expect, it } from 'vitest'
import type { Place } from '../places/places'
import { bandOf } from './bands'
import { hullFeatures, imageOf, layerPlan, pointFeatures } from './features'

const look = { gap: 5, scheme: 'light' as const, widthOf: () => 60 }

const sector = (id: number, more: Partial<Place> = {}): Place => ({
  at: [10, 50],
  count: 6,
  grades: new Map([
    [12, 2],
    [15, 4],
  ]),
  hull: hullOf([[10, 50]], 90),
  id,
  key: `area-${id}`,
  kind: 'sector',
  name: `Sector ${id}`,
  zooms: SECTOR_ZOOMS,
  ...more,
})

const block = (id: number, room: number, more: Partial<Place> = {}): Place => ({
  at: [10, 50],
  count: 3,
  grades: new Map(),
  id,
  key: `block-${id}`,
  kind: 'block',
  name: `Block ${id}`,
  room,
  text: '3',
  zooms: { fullFrom: 14, previewFrom: 11 },
  ...more,
})

describe('imageOf', () => {
  it('is one image for two sectors with the same summary', () => {
    expect(imageOf(sector(1), 'light')).toBe(imageOf(sector(2), 'light'))
  })

  it('changes with the count, a grade, the kind and the theme', () => {
    const names = [
      imageOf(sector(1), 'light'),
      imageOf(sector(1, { count: 7 }), 'light'),
      imageOf(sector(1, { grades: new Map([[12, 6]]) }), 'light'),
      imageOf(sector(1, { kind: 'area' }), 'light'),
      imageOf(sector(1), 'dark'),
    ]
    expect(new Set(names).size).toBe(names.length)
  })

  it('is one image for every block with the same text', () => {
    expect(imageOf(block(1, 14), 'light')).toBe(imageOf(block(2, 16, { name: 'Other' }), 'light'))
    expect(imageOf(block(1, 14), 'light')).not.toBe(imageOf(block(1, 14, { text: '?' }), 'light'))
  })
})

describe('pointFeatures', () => {
  const propsOf = (place: Place) => pointFeatures([place], look).features[0].properties!

  it('tells each layer which places it draws', () => {
    expect(propsOf(block(1, 14))).toMatchObject({
      image: imageOf(block(1, 14), 'light'),
      key: 'block-1',
      label: `block_${bandOf({ fullFrom: 15 })}`,
      marker: `block_${bandOf({ fullFrom: 14 })}`,
      name: 'Block 1',
      preview: bandOf({ fullFrom: 14, previewFrom: 11 }),
      sort: -3,
    })
    expect(propsOf(block(1, 14)).dot).toBeUndefined()
  })

  it('makes a block without room a dot until its room zoom, and names it from there', () => {
    expect(propsOf(block(1, 16.5))).toMatchObject({
      dot: bandOf({ fullFrom: 14, handover: 16.5 }),
      label: `block_${bandOf({ fullFrom: 16.5 })}`,
      marker: `block_${bandOf({ fullFrom: 16.5 })}`,
    })
  })

  it('notes where a name starts only for the zooms where its outline pushes it out', () => {
    const wide = propsOf(sector(1, { hull: hullOf([[10, 50]], 600) }))
    expect(wide.n12).toBeGreaterThan(2)
    expect(wide.n11).toBeUndefined()
    expect(Object.keys(wide).every((name) => !name.includes('.'))).toBe(true)
  })
})

describe('hullFeatures', () => {
  it('draws an outline per area and sector, and keeps a lone one apart', () => {
    const { features } = hullFeatures([sector(1), sector(2, { lone: true }), block(3, 14)])
    expect(features.map(({ properties }) => properties!.band)).toEqual([
      bandOf(SECTOR_ZOOMS),
      `${bandOf(SECTOR_ZOOMS)}_lone`,
    ])
    expect(features[0].geometry).toMatchObject({ type: 'Polygon' })
  })
})

describe('layerPlan', () => {
  const plan = layerPlan([
    sector(1),
    sector(2),
    sector(3, { kind: 'area', zooms: AREA_ZOOMS }),
    block(4, 14),
    block(5, 16.5),
    block(6, 16.5),
  ])

  it('has one set of layers for places that fade alike', () => {
    expect(plan.hulls.map(({ band }) => band)).toEqual([bandOf(AREA_ZOOMS), bandOf(SECTOR_ZOOMS)])
    expect(plan.dots).toEqual([
      { band: bandOf({ fullFrom: 14, handover: 16.5 }), zooms: { fullFrom: 14, handover: 16.5 } },
    ])
    expect(plan.previews).toHaveLength(1)
  })

  it('stacks markers with a parent above its children, and names with the higher priority on top', () => {
    expect(plan.markers.map(({ kind }) => kind)).toEqual(['block', 'block', 'sector', 'area'])
    expect(plan.labels.map(({ kind }) => kind)).toEqual(['area', 'sector', 'block', 'block'])
  })

  it('has a layer of names that always show for each zoom before a handover', () => {
    expect(plan.sure).toEqual([10, 13])
  })
})
