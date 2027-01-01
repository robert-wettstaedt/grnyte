import { AREA_ZOOMS, SECTOR_ZOOMS } from '@grnyte/shared/map/markers/fade'
import { hullOf } from '@grnyte/shared/map/markers/hull'
import { MAP_THEMES } from '@grnyte/shared/map/markers/look'
import type { ReactElement } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { begin, type Fading } from '../fading/stages'
import { fadingBands, hullBand, layerPlan } from '../layout/features'
import type { Place } from '../places/places'
import { outlineLayers } from './outlineLayers'
import { clearLayers, markerLayers } from './pointLayers'

vi.mock('react-native', () => ({ Platform: { OS: 'android' } }))
vi.mock('@maplibre/maplibre-react-native', () => ({ GeoJSONSource: () => null, Layer: () => null }))

const place = (id: number, kind: 'area' | 'sector', count: number): Place => ({
  at: [10, 50],
  count,
  grades: new Map(),
  hull: hullOf([[10, 50]], 90),
  id,
  key: `area-${id}`,
  kind,
  name: `Area ${id}`,
  zooms: kind === 'area' ? AREA_ZOOMS : SECTOR_ZOOMS,
})
const block = (id: number, count: number): Place => ({
  ...place(id, 'sector', count),
  hull: undefined,
  key: `block-${id}`,
  kind: 'block',
  room: 18,
  text: String(count),
  zooms: { fullFrom: 14, previewFrom: 11 },
})

const AREA = place(1, 'area', 5)
const PLACES = [AREA, place(2, 'sector', 3), block(3, 1)]
const scheme = 'light'
const plan = layerPlan(PLACES)

/** Every layer the map draws for a fade, by id. */
function drawn(fading: Fading, spacing = 250) {
  const bands = fadingBands(fading)
  const layers: ReactElement<{ id: string }>[] = [
    ...outlineLayers(plan, { bands, fading, theme: MAP_THEMES[scheme] }),
    ...markerLayers(plan, { again: { 'symbol-spacing': spacing }, bands, fading, scheme }),
    ...clearLayers(plan, { scheme }),
  ]
  return new Map(layers.map(({ props }) => [props.id, JSON.stringify(props)]))
}

const changed = (before: Map<string, string>, after: Map<string, string>) =>
  [...after].filter(([id, props]) => before.get(id) !== props).map(([id]) => id)

const rest = begin(undefined, PLACES, scheme, 10)
const ready = (places: Place[], zoom: number) => begin(rest, places, scheme, zoom)
const moving = (fading: Fading): Fading => ({ ...fading, stage: 'moving' })

describe('the layers of a fade', () => {
  it('leaves those of every other band alone when one marker gets another number', () => {
    const fading = ready([{ ...AREA, count: 2 }, ...PLACES.slice(1)], 10)
    const steady = changed(drawn(rest), drawn(fading)).filter((id) => !/^(fresh|gone)-/.test(id))
    expect(steady).toEqual([expect.stringMatching(/^marker-area_/)])
    expect(changed(drawn(fading), drawn(moving(fading)))).toEqual(['gone-1-dot', 'fresh-1-dot', 'gone-1', 'fresh-1'])
  })

  it('leaves a crowded block’s dot and its later marker to the fading layers, and no area’s', () => {
    const fading = ready([...PLACES.slice(0, 2), block(3, 2), block(4, 2)], 16)
    const steady = changed(drawn(rest), drawn(fading)).filter((id) => !/^(fresh|gone)-/.test(id))
    expect(steady).toEqual([expect.stringMatching(/^dot-/), expect.stringMatching(/^marker-block_/)])
  })

  it('fades the outline that goes, and no other kind’s', () => {
    const fading = ready(PLACES.slice(1), 10)
    const outlines = changed(drawn(fading), drawn(moving(fading))).filter((id) => /^(tint|outline)/.test(id))
    expect(outlines.length).toBeGreaterThan(0)
    const other = drawn(
      ready(
        PLACES.filter((one) => one.kind !== 'sector'),
        10,
      ),
    )
    const others = changed(drawn(rest), other).filter((id) => /^(tint|outline)/.test(id))
    expect(others.filter((id) => outlines.includes(id))).toEqual([])
  })

  it('keeps an outline that came in view after its fade, and touches no other band’s layers for it', () => {
    const wider = { ...AREA, count: 2, hull: hullOf([[10, 50]], 200) }
    const came = ready([wider, ...PLACES.slice(1)], 10)
    const outline = (fading: Fading) =>
      [...drawn(fading)].find(([id]) => id.startsWith(`outline-${hullBand(AREA)}`) && id.endsWith('fresh-1'))![1]
    expect(outline(came)).toContain('"line-opacity":0,')
    const done: Fading = { ...came, stage: 'done' }
    expect(outline(done)).toBe(outline(rest))
    expect(outline(done)).not.toContain('"line-opacity":0,')
    const others = changed(drawn(rest), drawn(came)).filter((id) => /^(tint|outline)/.test(id))
    expect(others.filter((id) => !id.includes(`-${hullBand(AREA)}-`))).toEqual([])
  })

  it('leaves the filters as they are when the fade is over: only the data changes then', () => {
    const fading = moving(ready([{ ...AREA, count: 2 }, ...PLACES.slice(1)], 10))
    const done: Fading = { ...fading, stage: 'done' }
    expect(changed(drawn(fading), drawn(done)).filter((id) => !/^(fresh|gone)-|-(fresh|gone)-\d$/.test(id))).toEqual([])
  })

  it('fades in every band after a set that waited: its tiles can hold a mark of any band', () => {
    const waited = ready([{ ...AREA, count: 2 }, ...PLACES.slice(1)], 10)
    // The next set lacks the bands of the sector and the block, whose layers stay.
    const back = drawn(begin(waited, [AREA], scheme, 10))
    const steady = [...back].filter(([id]) => /^(marker|dot)-/.test(id))
    expect(steady.filter(([, props]) => !props.includes('["get","fresh"]'))).toEqual([])
    const came = [...back].filter(([id]) => id.startsWith('outline-') && id.endsWith('fresh-1'))
    expect(came.length).toBeGreaterThan(1)
    expect(came.filter(([, props]) => !props.includes('"line-opacity":0,'))).toEqual([])
  })

  it('lays the tiles out again through a single layer', () => {
    expect(changed(drawn(rest), drawn(rest, 251))).toHaveLength(1)
  })
})
