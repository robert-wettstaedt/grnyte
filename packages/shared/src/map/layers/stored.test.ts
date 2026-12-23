import { mapLayerKey, mergeMapLayers, readMapLayers, type MapLayer } from '#map/layers/stored'
import { BARE, FULL, TEMPLATE, TEMPLATE_URL } from '#map/layers/stored.cases'
import { describe, expect, it } from 'vitest'

/** The same overlay as `FULL`, as a second region stored it: same endpoint and parameters, every
 *  other field deliberately different, so each merge rule is separately falsifiable. */
const FULL_ELSEWHERE: MapLayer = {
  attributions: ['Imagery: Region', 'Relief: Cantonal Office'],
  minZoom: 8,
  name: 'Topo map',
  opacity: 0.8,
  params: { FORMAT: 'image/png', LAYERS: 'topo' },
  type: 'wms',
  url: 'https://wms.example.com/service',
}

const OTHER_LAYER: MapLayer = { ...BARE, name: 'Relief', params: { LAYERS: 'relief' } }

describe('mapLayerKey', () => {
  it('ignores the order parameters happen to be stored in', () => {
    expect(mapLayerKey({ ...FULL, params: { FORMAT: 'image/png', LAYERS: 'topo' } })).toBe(
      // eslint-disable-next-line perfectionist/sort-objects -- the unsorted order is the test
      mapLayerKey({ ...FULL, params: { LAYERS: 'topo', FORMAT: 'image/png' } }),
    )
  })

  it('reads no parameters and none stored as the same layer', () => {
    expect(mapLayerKey({ ...FULL, params: null })).toBe(mapLayerKey({ ...FULL, params: {} }))
  })

  it("separates one endpoint's layers, which is the common shape of a public wms server", () => {
    expect(mapLayerKey(BARE)).not.toBe(mapLayerKey(OTHER_LAYER))
  })
})

describe('mergeMapLayers', () => {
  it('draws an overlay two regions both store exactly once', () => {
    expect(mergeMapLayers([FULL, FULL_ELSEWHERE])).toHaveLength(1)
  })

  it('collapses a duplicate stored twice inside one region', () => {
    expect(mergeMapLayers([BARE, { ...BARE, name: 'Copy' }])).toHaveLength(1)
  })

  it('keeps layers that differ only in the parameters selecting them', () => {
    expect(mergeMapLayers([BARE, OTHER_LAYER]).map((layer) => layer.name)).toEqual(['Bare layer', 'Relief'])
  })

  it('names the merged layer after both regions when they disagree', () => {
    expect(mergeMapLayers([FULL, FULL_ELSEWHERE])[0].name).toBe('Topographic / Topo map')
  })

  it('names it once when the two spellings differ only in case or spacing', () => {
    const merged = mergeMapLayers([FULL, { ...FULL_ELSEWHERE, name: ' topographic ' }])

    expect(merged).toHaveLength(1)
    expect(merged[0].name).toBe('Topographic')
  })

  it('takes the lowest zoom floor, and none at all if either region set none', () => {
    expect(mergeMapLayers([FULL, FULL_ELSEWHERE])[0].minZoom).toBe(8)
    expect(mergeMapLayers([FULL, { ...FULL_ELSEWHERE, minZoom: null }])[0].minZoom).toBeNull()
  })

  it('takes the most opaque, and full opacity if either region set none', () => {
    expect(mergeMapLayers([FULL, FULL_ELSEWHERE])[0].opacity).toBe(0.8)
    expect(mergeMapLayers([FULL, { ...FULL_ELSEWHERE, opacity: null }])[0].opacity).toBeNull()
  })

  it('credits both regions, without repeating a credit they share', () => {
    expect(mergeMapLayers([FULL, FULL_ELSEWHERE])[0].attributions).toEqual([
      'Data: Survey Office',
      'Imagery: Region',
      'Relief: Cantonal Office',
    ])
  })

  it('leaves a layer nobody credits uncredited', () => {
    const merged = mergeMapLayers([BARE, { ...BARE, name: 'Copy' }])

    expect(merged).toHaveLength(1)
    expect(merged[0].attributions).toBeNull()
  })

  it('leaves a merged layer where the first region drew it, so its stacking is unchanged', () => {
    expect(mergeMapLayers([OTHER_LAYER, FULL, FULL_ELSEWHERE]).map((layer) => layer.name)).toEqual([
      'Relief',
      'Topographic / Topo map',
    ])
  })

  it('draws a template two regions both store once, still as a template', () => {
    const merged = mergeMapLayers([TEMPLATE, { ...TEMPLATE, name: 'Schummerung' }])

    expect(merged).toHaveLength(1)
    expect(merged[0]).toMatchObject({ type: 'template', url: TEMPLATE_URL })
  })

  it('keeps two different template addresses apart', () => {
    expect(mergeMapLayers([TEMPLATE, { ...TEMPLATE, url: `${TEMPLATE_URL}&layers=show:1` }])).toHaveLength(2)
  })

  it('takes the lowest zoom cap any region set, since a cap only hides a service placeholder', () => {
    expect(
      mergeMapLayers([
        { ...TEMPLATE, maxZoom: 16 },
        { ...TEMPLATE, maxZoom: 15 },
      ])[0].maxZoom,
    ).toBe(15)
    expect(mergeMapLayers([TEMPLATE, { ...TEMPLATE, maxZoom: 15 }])[0].maxZoom).toBe(15)
    expect(mergeMapLayers([TEMPLATE, TEMPLATE])[0].maxZoom).toBeUndefined()
  })

  it('covers the union of the duplicates, since each region relies on its own ground', () => {
    expect(
      mergeMapLayers([
        { ...TEMPLATE, bounds: [10, 46, 12, 47] },
        { ...TEMPLATE, bounds: [11, 45, 13, 46.5] },
      ])[0].bounds,
    ).toEqual([10, 45, 13, 47])
  })

  it('covers everywhere when any duplicate has no coverage, even when the covered one comes first', () => {
    // First, because the merge spreads the first duplicate: its rectangle must not survive.
    expect(mergeMapLayers([{ ...TEMPLATE, bounds: [10, 46, 12, 47] }, TEMPLATE])[0].bounds).toBeUndefined()
  })

  it('leaves a layer only one region has untouched', () => {
    expect(mergeMapLayers([FULL])).toEqual([FULL])
  })
})

describe('readMapLayers', () => {
  it('drops the one layer the map cannot draw, and says the list is not whole', () => {
    expect(readMapLayers([FULL, { ...TEMPLATE, url: 7 }])).toEqual({ exact: false, layers: [FULL] })
  })

  it('reads nothing from what is no list', () => {
    expect(readMapLayers('broken')).toEqual({ exact: false, layers: [] })
  })
})
