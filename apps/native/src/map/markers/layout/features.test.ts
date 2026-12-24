import { AREA_ZOOMS, SECTOR_ZOOMS } from '@grnyte/shared/map/markers/fade'
import { hullOf } from '@grnyte/shared/map/markers/hull'
import { featureFilter, type FilterSpecification } from '@maplibre/maplibre-gl-style-spec'
import { describe, expect, it } from 'vitest'
import type { Place } from '../places/places'
import { bandOf, othersIn, steadyIn, toNative } from './bands'
import { asDrawn, bareFrom, belowFilter, hullFeatures, imageOf, layerPlan, openIn, pointFeatures } from './features'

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

  it('hangs a name from its outline at the zooms where that would run through it, and at no other', () => {
    const [own, ...hung] = pointFeatures([sector(1, { hull: hullOf([[10, 50]], 600) })], look).features
    expect(own.properties).toMatchObject({ h11: 1, h12: 1 })
    expect(hung.map(({ properties }) => properties!.hung)).toEqual(['sector_11_14__11', 'sector_11_14__12'])
    expect(hung[1].properties).toMatchObject({ key: 'area-1', name: 'Sector 1', sort: -6 })
    expect(hung[1].properties!.label).toBeUndefined()
    expect((hung[1].geometry as GeoJSON.Point).coordinates[1]).toBeLessThan(50)

    const small = pointFeatures([sector(1, { hull: hullOf([[10, 50]], 5) })], look).features
    expect(small).toHaveLength(1)
    expect(Object.keys(small[0].properties!).filter((name) => /^h\d/.test(name))).toEqual([])
  })
})

describe('belowFilter', () => {
  /** What the names below their markers draw with the map in the tiles of a whole zoom. */
  const shown = (hull: Place['hull'], zoom: number) => {
    const { filter } = featureFilter(belowFilter('sector_11_14_', [11, 12]), 'layers[0].filter')
    return pointFeatures([sector(1, { hull }), block(2, 14)], look)
      .features.filter(({ properties }) => filter({ zoom: toNative(zoom) }, { properties, type: 1 } as never))
      .map(({ properties }) => properties!.hung ?? 'own')
  }

  it('draws each name once at every zoom, also just before its marker is in full view', () => {
    const wide = hullOf([[10, 50]], 600)
    expect(shown(wide, 10)).toEqual(['sector_11_14__11'])
    expect(shown(wide, 11)).toEqual(['sector_11_14__11'])
    expect(shown(wide, 12)).toEqual(['sector_11_14__12'])
    for (const zoom of [10, 11, 12]) expect(shown(undefined, zoom)).toEqual(['own'])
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

  it('marks the ones that fade for the layers that do so', () => {
    const { features } = hullFeatures([sector(1), sector(2)], { came: new Set(['area-2']), left: [sector(3)], turn: 1 })
    expect(features.map(({ properties }) => [properties!.key, properties!.fades])).toEqual([
      ['area-3', 'gone-1'],
      ['area-1', 'steady'],
      ['area-2', 'fresh-1'],
    ])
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

describe('bareFrom', () => {
  // Two thirds of a sector's marker are 21.3 points: a circle of 280 m is as wide just before zoom 12.
  const round = (metres: number, more: Partial<Place> = {}) => sector(1, { hull: hullOf([[10, 50]], metres), ...more })

  it('is the whole zoom from which an outline is larger than its marker', () => {
    expect(bareFrom(round(280))).toBe(12)
    expect(bareFrom(round(140))).toBe(13)
  })

  it('is absent for an outline larger from the start: it is a preview before that, and stays', () => {
    expect(bareFrom(round(900))).toBeUndefined()
  })

  it('ends where the marker has handed over, however small the outline', () => {
    expect(bareFrom(round(5))).toBe(SECTOR_ZOOMS.handover)
  })

  it('is noted on the outline for its layers', () => {
    const [small, large] = hullFeatures([round(5), round(900)]).features.map(({ properties }) => properties!)
    expect(small.bare).toBe(14)
    expect(large.bare).toBeUndefined()
  })
})

describe('the layers beside an open place', () => {
  const places = [sector(1), sector(2), sector(3, { kind: 'area', zooms: AREA_ZOOMS }), block(4, 16), block(5, 14)]
  const plan = layerPlan(places)
  const layers = [
    ...plan.hulls.map(({ band }) => ['band', band] as const),
    ...plan.labels.map(({ band }) => ['label', band] as const),
  ]
  const pointLayers = [
    ...plan.dots.map(({ band }) => ['dot', band] as const),
    ...plan.markers.map(({ band }) => ['marker', band] as const),
  ]
  const features = [...pointFeatures(places, look).features, ...hullFeatures(places).features]
  const keysIn = (filter: FilterSpecification, among = features) => {
    const { filter: lets } = featureFilter(filter, 'layers[0].filter')
    return among
      .filter(({ properties }) => lets({ zoom: 14 }, { properties: properties!, type: 1 }))
      .map(({ properties }) => properties!.key)
  }
  const drawn = (open?: Place) =>
    layers.map(([property, band]) => keysIn(othersIn(property, band, open && openIn(places, open))))

  it.each(places)('of names and outlines draw every other place and leave out $key', (open) => {
    expect(drawn(open)).toEqual(drawn().map((keys) => keys.filter((key) => key !== open.key)))
    expect(drawn(open)).not.toEqual(drawn())
  })

  it('of markers and dots draw the open place too, under its ring', () => {
    const all = pointLayers.flatMap(([property, band]) => keysIn(steadyIn(property, band)))
    expect(all.sort()).toEqual([...places.map(({ key }) => key), 'block-4'].sort())
  })

  it('of markers and dots leave the places that fade in to the layer of their turn', () => {
    const fading = pointFeatures(places, look, { fresh: new Map([['block-5', 'image']]), gone: [], turn: 1 }).features
    const steady = (turn: 0 | 1) =>
      pointLayers.flatMap(([property, band]) => keysIn(steadyIn(property, band, turn), fading))
    expect(steady(1)).not.toContain('block-5')
    expect(steady(1)).toContain('block-4')
    expect(steady(0)).toContain('block-5')
  })

  it('keep their filter unless they would draw it', () => {
    const changed = layers.filter(
      ([property, band]) =>
        JSON.stringify(othersIn(property, band, openIn(places, places[3]))) !==
        JSON.stringify(othersIn(property, band)),
    )
    expect(changed.map(([property]) => property)).toEqual(['label'])
  })

  it('go by the place as it is drawn, not as it is about to be', () => {
    const later = block(4, 14)
    expect(openIn(places, later)).toEqual(openIn(places, places[3]))
    expect(asDrawn(places, later)).toBe(places[3])
    expect(asDrawn([], later)).toBe(later)
  })
})
