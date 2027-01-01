import type { ReactElement } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { isLaidOut, probeLayer, withProbe, type Query } from './laidOut'

vi.mock('@maplibre/maplibre-react-native', () => ({ Layer: () => null }))

const EMPTY: GeoJSON.FeatureCollection = { features: [], type: 'FeatureCollection' }
const probe = (source: 'hulls' | 'points', set: number) => withProbe(EMPTY, source, set).features[0]
/** A map whose tiles on screen were laid out with these probes. */
const mapOf = (...drawn: GeoJSON.Feature[]) =>
  vi.fn<Query>(({ filter }) => {
    const [, , set] = filter as [string, unknown, number]
    return Promise.resolve(drawn.filter(({ properties }) => properties!.probe === set))
  })

describe('isLaidOut', () => {
  it('asks the probe layers for the set', async () => {
    const drawn = mapOf()
    await isLaidOut({ set: 3 }, drawn)
    const ids = (['hulls', 'points'] as const).map(
      (source) => (probeLayer(source) as ReactElement<{ id: string }>).props.id,
    )
    expect(drawn.mock.calls).toEqual([[{ filter: ['==', ['get', 'probe'], 3], layers: ids }]])
  })

  it('waits until a tile of each source holds the set', async () => {
    expect(await isLaidOut({ set: 3 }, mapOf(probe('hulls', 2), probe('points', 2)))).toBe(false)
    // The outlines are few and come first.
    expect(await isLaidOut({ set: 3 }, mapOf(probe('hulls', 3), probe('points', 2)))).toBe(false)
    expect(await isLaidOut({ set: 3 }, mapOf(probe('hulls', 2), probe('points', 3)))).toBe(false)
    expect(await isLaidOut({ set: 3 }, mapOf(probe('hulls', 3), probe('points', 3), probe('points', 2)))).toBe(true)
  })

  it('goes on without a map', async () => {
    expect(await isLaidOut({ set: 3 }, () => undefined)).toBe(true)
  })

  it('adds the probe to the features, over the whole world', () => {
    const one: GeoJSON.Feature = { geometry: { coordinates: [10, 50], type: 'Point' }, properties: {}, type: 'Feature' }
    const { features } = withProbe({ ...EMPTY, features: [one] }, 'points', 4)
    expect(features).toEqual([one, expect.objectContaining({ properties: { of: 'points', probe: 4 } })])
    expect(features[1].geometry).toMatchObject({ type: 'Polygon' })
  })
})
