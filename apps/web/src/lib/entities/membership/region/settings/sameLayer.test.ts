import type { MapLayer } from '@grnyte/shared/map/layers/stored'
/** `sameLayer` decides whether a layer changed since a form loaded it; `mapLayersText` keys the form's seed. */
import { assert, describe, expect, it } from 'vitest'
import { mapLayersText, readRegionSettings, sameLayer } from './settings'

const layer = (name: string, extra: Partial<MapLayer> = {}): MapLayer => ({
  attributions: null,
  minZoom: null,
  name,
  opacity: null,
  params: null,
  type: 'wms',
  url: `https://example.test/${name}`,
  ...extra,
})

describe('sameLayer and mapLayersText', () => {
  it('keys a list on its order and on every layer in it', () => {
    expect(mapLayersText([layer('a'), layer('b')])).toBe(mapLayersText([layer('a'), layer('b')]))
    expect(mapLayersText([layer('a'), layer('b')])).not.toBe(mapLayersText([layer('b'), layer('a')]))
    expect(mapLayersText([layer('a'), layer('b')])).not.toBe(mapLayersText([layer('a'), layer('c')]))
  })

  it('finds a real stored row the same after reading it again, and the reader copies it', () => {
    const blob = {
      mapLayers: [
        {
          attributions: [
            '© <a href="https://geodaten.bayern.de/" target="_blank">Bayerische Vermessungsverwaltung</a>',
            '© <a href="http://www.bkg.bund.de/" target="_blank">Bundesamt für Kartographie und Geodäsie (2022)</a>',
            '<a href="https://sg.geodatenzentrum.de/web_public/Datenquellen_TopPlus_Open.pdf" target="_blank">Datenquellen</a>',
          ],
          minZoom: 14,
          name: 'Bayern Relief',
          opacity: 0.7,
          params: { LAYERS: 'by_relief_schraeglicht' },
          type: 'wms',
          url: 'https://geoservices.bayern.de/od/wms/dgm/v1/relief',
        },
      ],
    }

    const stored = readRegionSettings(blob)

    expect(stored.layersComplete).toBe(true)
    // A `was` comes back as JSON and is read again before the handler compares it.
    const again = readRegionSettings(JSON.parse(JSON.stringify(stored.settings)))
    expect(sameLayer(stored.settings.mapLayers[0], again.settings.mapLayers[0])).toBe(true)

    // Identity, not equality: equal fingerprints hold whether or not the reader aliases its
    // input. What matters is that the caller cannot reach into the blob.
    expect(stored.settings.mapLayers).not.toBe(blob.mapLayers)
    expect(stored.settings.mapLayers[0]).not.toBe(blob.mapLayers[0])
    // The nested containers too, cloned today only because zod builds fresh ones.
    const [first] = stored.settings.mapLayers
    assert(first.type === 'wms')
    expect(first.params).not.toBe(blob.mapLayers[0].params)
    expect(first.attributions).not.toBe(blob.mapLayers[0].attributions)
  })

  it('tells a set maximum zoom apart, and an unset one from none', () => {
    expect(sameLayer(layer('a', { maxZoom: 15 }), layer('a'))).toBe(false)
    expect(sameLayer(layer('a', { maxZoom: null }), layer('a'))).toBe(true)
  })

  it('tells a set coverage apart, and an unset one from none', () => {
    const covered = layer('a', { bounds: [10, 46, 13, 47] })

    expect(sameLayer(covered, layer('a'))).toBe(false)
    expect(sameLayer(covered, layer('a', { bounds: [10, 46, 13, 48] }))).toBe(false)
    expect(sameLayer(layer('a', { bounds: null }), layer('a'))).toBe(true)
    // A cap and a coverage are both optional tails; one must never read as the other.
    expect(sameLayer(layer('a', { bounds: [10, 46, 13, 47], maxZoom: 15 }), layer('a', { maxZoom: 15 }))).toBe(false)
  })

  it('ignores the key order of a layer params object', () => {
    // Built by assignment, not as literals: the formatter sorts keys in a literal, which would
    // make both sides identical and the assertion vacuous.
    const ordered: Record<string, string> = {}
    ordered.LAYERS = 'x'
    ordered.VERSION = '1.3.0'
    const reversed: Record<string, string> = {}
    reversed.VERSION = '1.3.0'
    reversed.LAYERS = 'x'

    expect(Object.keys(ordered)).not.toEqual(Object.keys(reversed))
    expect(sameLayer(layer('a', { params: ordered }), layer('a', { params: reversed }))).toBe(true)
  })
})
